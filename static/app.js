const $ = (id) => document.getElementById(id);

const dropzone = $("dropzone");
const fileInput = $("fileInput");
const siteName = $("siteName");
const progressBox = $("progress");
const progressFill = $("progressFill");
const progressPct = $("progressPct");
const progressLabel = $("progressLabel");
const resultBox = $("result");
const errorBox = $("error");
const { t, getLang } = window.DeploylyI18n;
const Topics = window.DeploylyTopics;

let currentUser = null;
let lastSites = [];
let lastInvites = [];
let invitableUsers = [];
let lastEntry = null;
let editingSite = null;

const siteUrl = (id) => `${location.origin}/sites/${id}/`;

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.hidden = false;
}
function clearMessages() {
  errorBox.hidden = true;
  resultBox.hidden = true;
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}
function topicLabel(topic) {
  return Topics.label(topic || "other");
}

function refreshTopicSelects() {
  Topics.fillSelect($("siteTopic"), { includeBlank: true, blankText: t("topicLabel") });
  Topics.fillSelect($("siteTopicFilter"), { includeBlank: true, blankText: t("allTopics") });
  Topics.fillSelect($("editTopic"));
  // 若筛选主题已不存在则回退
  if ($("siteTopicFilter") && $("siteTopicFilter").value && !Topics.find($("siteTopicFilter").value)) {
    $("siteTopicFilter").value = "";
  }
  renderSites();
}

async function api(url, options = {}) {
  let finalUrl = url;
  if (options.params) {
    const query = new URLSearchParams(options.params).toString();
    if (query) finalUrl += (finalUrl.includes("?") ? "&" : "?") + query;
  }
  const res = await fetch(finalUrl, options);
  if (res.status === 401) {
    location.replace("/login");
    throw new Error("Unauthorized");
  }
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

// ---------- 登录状态 ----------
function updateUserChip() {
  if (!currentUser) return;
  const isAdmin = currentUser.role === "admin";
  $("userChip").innerHTML = `${escapeHtml(currentUser.username)}
    <span class="role-badge ${isAdmin ? "admin" : ""}">${isAdmin ? t("adminRole") : t("user")}</span>`;
  $("sitesDesc").textContent = t("sitesDescCollab");
}

async function initUser() {
  const { ok, data } = await api("/api/me");
  if (!ok) return;
  currentUser = data;
  updateUserChip();
  $("adminLink").hidden = data.role !== "admin";

  $("logoutBtn").onclick = async () => {
    await fetch("/api/logout", { method: "POST" });
    location.replace("/login");
  };

  loadSites();
  loadInvites();
}

// ---------- 上传 ----------
function uploadFile(file) {
  clearMessages();
  if (!file) return;
  if (!/\.zip$/i.test(file.name) && !/\.html?$/i.test(file.name)) {
    showError(t("errFileType"));
    return;
  }
  if (file.size > 50 * 1024 * 1024) {
    showError(t("errTooLarge"));
    return;
  }

  const form = new FormData();
  form.append("file", file);
  form.append("name", siteName.value.trim());
  form.append("description", $("siteDesc").value.trim());
  form.append("topic", $("siteTopic").value || "other");

  progressBox.hidden = false;
  progressFill.style.width = "0%";
  progressPct.textContent = "0%";
  progressLabel.textContent = t("uploading");

  const xhr = new XMLHttpRequest();
  xhr.open("POST", "/api/upload");
  xhr.upload.onprogress = (e) => {
    if (e.lengthComputable) {
      const pct = Math.round((e.loaded / e.total) * 100);
      progressFill.style.width = pct + "%";
      progressPct.textContent = pct + "%";
    }
  };
  xhr.onload = () => {
    progressBox.hidden = true;
    if (xhr.status === 200) {
      const entry = JSON.parse(xhr.responseText);
      showResult(entry);
      $("siteTopic").value = "";
      loadSites();
    } else {
      let msg = t("errUpload");
      try { msg = JSON.parse(xhr.responseText).detail || msg; } catch (_) {}
      showError(msg);
    }
  };
  xhr.onerror = () => {
    progressBox.hidden = true;
    showError(t("errNetwork"));
  };
  xhr.send(form);
}

function showResult(entry) {
  lastEntry = entry;
  const url = siteUrl(entry.id);
  $("resultUrl").textContent = url;
  $("resultMeta").textContent = `${entry.name} · ${entry.file_count} ${t("files")} · ${formatSize(entry.size)}`;
  $("visitBtn").href = url;
  $("copyBtn").onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      $("copyBtn").textContent = t("copied");
      setTimeout(() => ($("copyBtn").textContent = t("copyLink")), 1800);
    } catch (_) {
      prompt(t("copyPrompt"), url);
    }
  };
  resultBox.hidden = false;
  resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

$("pickBtn").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", (e) => {
  uploadFile(e.target.files[0]);
  fileInput.value = "";
});

["dragenter", "dragover"].forEach((evt) =>
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  })
);
["dragleave", "drop"].forEach((evt) =>
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    if (evt === "dragleave" && dropzone.contains(e.relatedTarget)) return;
    dropzone.classList.remove("dragover");
  })
);
dropzone.addEventListener("drop", (e) => {
  const file = e.dataTransfer.files[0];
  if (file) uploadFile(file);
});

// ---------- 站点列表 ----------
function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}
function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso.replace("T", " "));
  const locale = getLang() === "en" ? "en-US" : getLang() === "zh-TW" ? "zh-TW" : "zh-CN";
  return isNaN(d) ? iso : d.toLocaleString(locale, { hour12: false });
}

function renderSites() {
  const grid = $("grid");
  grid.innerHTML = "";
  const searchEl = $("siteSearch");
  const raw = searchEl ? (searchEl.value || "").trim() : "";
  const byId = raw.startsWith("#");
  const keyword = raw.toLowerCase();
  const idQuery = raw.slice(1).toLowerCase();
  const topicFilter = $("siteTopicFilter") ? $("siteTopicFilter").value : "";
  const sites = lastSites.filter((s) => {
    if (topicFilter && (s.topic || "other") !== topicFilter) return false;
    if (!raw) return true;
    if (byId) return (s.id || "").toLowerCase().includes(idQuery);
    return (
      (s.name || "").toLowerCase().includes(keyword) ||
      (s.description || "").toLowerCase().includes(keyword) ||
      (s.owner || "").toLowerCase().includes(keyword)
    );
  });
  $("counter").textContent = `${sites.length} ${t("siteCount")}`;
  $("empty").hidden = sites.length > 0;

  sites.forEach((site) => {
    const url = siteUrl(site.id);
    const card = document.createElement("div");
    card.className = "card";
    const owner = site.owner
      ? `<span class="owner-tag">${escapeHtml(site.owner)}</span>` : "";
    const isCollab = site.permission === "edit";
    const collabTag = isCollab ? `<span class="collab-tag">${t("invitedBadge")}</span>` : "";
    const topicTag = `<span class="topic-tag topic-${Topics.cssClass(site.topic || "other")}">${topicLabel(site.topic)}</span>`;
    card.innerHTML = `
      <div class="thumb">
        ${site.has_index ? `<iframe src="${url}" loading="lazy" tabindex="-1" title="${t("preview")}"></iframe>` : ""}
        <span class="thumb-badge">${site.has_index ? t("preview") : t("noIndex")}</span>
      </div>
      <div class="card-body">
        <div class="card-title" title="${escapeHtml(site.name)}">${escapeHtml(site.name)}${topicTag}${owner}${collabTag}</div>
        <div class="card-url" title="${url}">${url}</div>
        <span class="site-id" title="${t("copyId")}">#${escapeHtml(site.id)}</span>
        <div class="card-meta">
          <span>${site.file_count} ${t("files")}</span><span>${formatSize(site.size)}</span>
          <span>${formatTime(site.created_at)}</span>
        </div>
        ${site.updated_at ? `<div class="card-updated">${t("updatedAt")} ${formatTime(site.updated_at)}</div>` : ""}
        <div class="card-actions">
          <a class="btn btn-solid" href="${url}" target="_blank" rel="noopener">${t("visit")}</a>
          <button class="btn btn-ghost copy-card" type="button">${t("copy")}</button>
          <button class="btn btn-ghost edit-card" type="button">${t("edit")}</button>
          ${site.can_manage ? `<button class="btn delete-btn" type="button">${t("delete")}</button>` : ""}
        </div>
      </div>`;
    card.querySelector(".copy-card").onclick = async () => {
      try { await navigator.clipboard.writeText(url); } catch (_) { prompt(t("copyPrompt"), url); }
    };
    const idEl = card.querySelector(".site-id");
    idEl.onclick = async () => {
      try {
        await navigator.clipboard.writeText(site.id);
        const original = idEl.textContent;
        idEl.textContent = t("copied");
        setTimeout(() => (idEl.textContent = original), 1200);
      } catch (_) {}
    };
    card.querySelector(".edit-card").onclick = () => openEditModal(site);
    const delBtn = card.querySelector(".delete-btn");
    if (delBtn) {
      delBtn.onclick = async () => {
        if (!confirm(t("confirmDeleteSite", { name: site.name }))) return;
        await fetch(`/api/sites/${site.id}`, { method: "DELETE" });
        loadSites();
      };
    }
    grid.appendChild(card);
  });
}

async function loadSites() {
  const { data: sites } = await api("/api/sites");
  lastSites = sites;
  renderSites();
}

// ---------- 待处理邀请 ----------
function renderInvites() {
  const panel = $("invitesPanel");
  panel.hidden = lastInvites.length === 0;
  $("inviteCount").textContent = lastInvites.length;
  const list = $("inviteList");
  list.innerHTML = "";
  lastInvites.forEach((invite) => {
    const row = document.createElement("div");
    row.className = "invite-row";
    row.innerHTML = `
      <div class="invite-info">
        <span class="invite-name">${escapeHtml(invite.site_name)}</span>
        <span class="invite-meta">${t("invitedBy")} ${escapeHtml(invite.from)} · ${formatTime(invite.created_at)}</span>
      </div>
      <div class="invite-actions">
        <button class="btn btn-solid invite-accept" type="button">${t("accept")}</button>
        <button class="btn btn-ghost invite-decline" type="button">${t("decline")}</button>
      </div>`;
    row.querySelector(".invite-accept").onclick = async () => {
      const res = await api(`/api/invites/${invite.id}/accept`, { method: "POST" });
      if (res.ok) {
        loadInvites();
        loadSites();
        showToast(t("inviteAccepted"));
      }
    };
    row.querySelector(".invite-decline").onclick = async () => {
      const res = await api(`/api/invites/${invite.id}/decline`, { method: "POST" });
      if (res.ok) {
        loadInvites();
        showToast(t("inviteDeclined"));
      }
    };
    list.appendChild(row);
  });
}

async function loadInvites() {
  const { data } = await api("/api/invites");
  lastInvites = data;
  renderInvites();
}

function showToast(msg) {
  let toast = $("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

// ---------- 编辑 / 协作弹窗 ----------
async function openEditModal(site) {
  editingSite = site;
  filesSite = site;
  currentFile = null;
  switchEditTab("basic");
  $("editName").value = site.name || "";
  $("editDesc").value = site.description && !/^由 .+ 上传的网页项目 · \d+ 个文件$/.test(site.description)
    ? site.description : "";
  $("editTopic").value = site.topic || "other";
  $("editFile").value = "";
  $("editMsg").textContent = "";
  $("inviteMsg").textContent = "";
  $("editModal").hidden = false;

  const canManage = !!site.can_manage;
  $("collabSection").hidden = !canManage;
  if (canManage) {
    await loadCollaborators(site.id);
    if (!invitableUsers.length) {
      const { data } = await api("/api/invitable-users");
      invitableUsers = data;
    }
    renderCollabList();
  }
}

function closeEditModal() {
  $("editModal").hidden = true;
  editingSite = null;
  filesSite = null;
  currentFile = null;
}

$("editClose").onclick = closeEditModal;
$("editCancel").onclick = closeEditModal;
$("editBackdrop").onclick = closeEditModal;

// 编辑弹窗标签页切换
function switchEditTab(tab) {
  document.querySelectorAll(".modal-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  $("tabBasic").hidden = tab !== "basic";
  $("tabFiles").hidden = tab !== "files";
  if (tab === "files" && filesSite) {
    loadFiles();
  }
}

document.querySelectorAll(".modal-tab").forEach((btn) => {
  btn.addEventListener("click", () => switchEditTab(btn.dataset.tab));
});

let currentCollabs = [];
async function loadCollaborators(siteId) {
  const { data } = await api(`/api/sites/${siteId}/collaborators`);
  currentCollabs = data.collaborators || [];
}

function renderCollabList() {
  const list = $("collabList");
  list.innerHTML = "";
  const owner = editingSite ? editingSite.owner : "";
  const ownerRow = document.createElement("div");
  ownerRow.className = "collab-row";
  ownerRow.innerHTML = `<span class="collab-name">${escapeHtml(owner)} <span class="role-badge admin">${t("owner")}</span></span>`;
  list.appendChild(ownerRow);

  if (!currentCollabs.length) {
    const empty = document.createElement("div");
    empty.className = "collab-empty";
    empty.textContent = t("noCollabs");
    list.appendChild(empty);
    return;
  }
  currentCollabs.forEach((name) => {
    const row = document.createElement("div");
    row.className = "collab-row";
    row.innerHTML = `
      <span class="collab-name">${escapeHtml(name)}</span>
      <button class="btn btn-danger" type="button">${t("removeCollab")}</button>`;
    row.querySelector("button").onclick = async () => {
      if (!confirm(t("confirmRemoveCollab", { name }))) return;
      const res = await api(`/api/sites/${editingSite.id}/collaborators/${encodeURIComponent(name)}`, { method: "DELETE" });
      if (res.ok) {
        await loadCollaborators(editingSite.id);
        renderCollabList();
        loadSites();
      }
    };
    list.appendChild(row);
  });
}

$("editForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!editingSite) return;
  const msg = $("editMsg");
  msg.textContent = "";
  const form = new FormData();
  form.append("name", $("editName").value.trim());
  form.append("description", $("editDesc").value.trim());
  form.append("topic", $("editTopic").value);
  const file = $("editFile").files[0];
  if (file) form.append("file", file);

  const res = await api(`/api/sites/${editingSite.id}/update`, { method: "POST", body: form });
  if (res.ok) {
    msg.className = "form-msg ok";
    msg.textContent = t("updated");
    $("editFile").value = "";
    lastSites = lastSites.map((s) => (s.id === res.data.id ? { ...s, ...res.data, permission: s.permission, can_manage: s.can_manage } : s));
    renderSites();
    showToast(t("updated"));
  } else {
    msg.className = "form-msg err";
    msg.textContent = res.data.detail || t("errUpload");
  }
});

$("inviteForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!editingSite) return;
  const msg = $("inviteMsg");
  msg.textContent = "";
  const username = $("inviteUser").value.trim();
  if (!username) return;
  if (!invitableUsers.some((u) => u.username === username)) {
    msg.className = "form-msg err";
    msg.textContent = t("errUserNotFound") || "用户不存在";
    return;
  }
  const form = new FormData();
  form.append("username", username);
  const res = await api(`/api/sites/${editingSite.id}/invite`, { method: "POST", body: form });
  msg.className = "form-msg " + (res.ok ? "ok" : "err");
  msg.textContent = res.ok ? t("inviteSent") : (res.data.detail || t("createFailed"));
  if (res.ok) $("inviteUser").value = "";
});

// ---------- 修改密码 ----------
$("changePwForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const msg = $("pwMsg");
  const form = new FormData();
  form.append("old_password", $("oldPw").value);
  form.append("new_password", $("newPw").value);
  const res = await api("/api/change-password", { method: "POST", body: form });
  msg.className = "form-msg " + (res.ok ? "ok" : "err");
  msg.textContent = res.ok ? t("pwChanged") : res.data.detail || t("changeFailed");
  if (res.ok) $("changePwForm").reset();
});

// ---------- 在线文件管理 ----------
let filesSite = null;
let currentFile = null;

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

function fileIcon(name) {
  const ext = (name.split(".").pop() || "").toLowerCase();
  if (["html", "htm", "vue", "jsx", "tsx"].includes(ext)) return "<>";
  if (["css", "scss", "less"].includes(ext)) return "#";
  if (["js", "mjs", "ts", "json"].includes(ext)) return "{}";
  if (["md", "txt", "csv"].includes(ext)) return "≡";
  return "·";
}

async function loadFiles() {
  if (!filesSite) return;
  const { data: files, ok } = await api(`/api/sites/${filesSite.id}/files`);
  if (!ok) return;
  const list = $("filesList");
  list.innerHTML = "";
  if (!files.length) {
    list.innerHTML = `<div class="files-empty">${t("noFiles")}</div>`;
    return;
  }
  files.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "file-item" + (currentFile === f.path ? " active" : "");
    btn.innerHTML = `
      <span class="fi-icon">${fileIcon(f.name)}</span>
      <span class="fi-name" title="${escapeHtml(f.path)}">${escapeHtml(f.path)}</span>
      ${f.editable ? "" : '<span class="fi-lock" title="' + t("binaryFileHint") + '">🔒</span>'}
      <span class="fi-size">${formatFileSize(f.size)}</span>`;
    btn.onclick = () => selectFile(f);
    list.appendChild(btn);
  });
}

async function selectFile(f) {
  if (!f.editable) {
    showToast(t("binaryFileHint"));
    return;
  }
  const { data, ok } = await api(`/api/sites/${filesSite.id}/files/content`, {
    params: { path: f.path },
  });
  if (!ok) return;
  currentFile = f.path;
  $("editorPath").textContent = f.path;
  $("fileEditor").value = data.content || "";
  $("fileEditor").hidden = false;
  $("filesEditorEmpty").hidden = true;
  $("filesEditorHead").hidden = false;
  $("filesEditorActions").hidden = false;
  $("deleteFileBtn").hidden = false;
  $("fileMsg").textContent = "";
  loadFiles();
}

$("newFileBtn").onclick = async () => {
  if (!filesSite) return;
  const path = prompt(t("newFilePrompt"), "new-page.html");
  if (!path || !path.trim()) return;
  const clean = path.trim().replace(/^\/+/, "");
  const { ok, data } = await api(`/api/sites/${filesSite.id}/files/content`, {
    method: "PUT",
    body: JSON.stringify({ path: clean, content: "<!-- new file -->\n" }),
    headers: { "Content-Type": "application/json" },
  });
  if (ok) {
    showToast(t("fileCreated"));
    await loadFiles();
    const f = { path: clean, name: clean.split("/").pop(), size: 0, editable: true };
    selectFile(f);
  } else {
    showToast(data.detail || t("operationFailed"));
  }
};

$("saveFileBtn").onclick = async () => {
  if (!filesSite || !currentFile) return;
  const msg = $("fileMsg");
  msg.className = "form-msg";
  msg.textContent = t("saving");
  const { ok, data } = await api(`/api/sites/${filesSite.id}/files/content`, {
    method: "PUT",
    body: JSON.stringify({ path: currentFile, content: $("fileEditor").value }),
    headers: { "Content-Type": "application/json" },
  });
  msg.className = "form-msg " + (ok ? "ok" : "err");
  msg.textContent = ok ? t("fileSaved") : data.detail || t("operationFailed");
  if (ok) {
    showToast(t("fileSaved"));
    loadFiles();
    loadSites();
  }
};

$("deleteFileBtn").onclick = async () => {
  if (!filesSite || !currentFile) return;
  if (!confirm(t("confirmDeleteFile", { name: currentFile }))) return;
  const { ok, data } = await api(`/api/sites/${filesSite.id}/files/content`, {
    method: "DELETE",
    params: { path: currentFile },
  });
  if (ok) {
    showToast(t("fileDeleted"));
    currentFile = null;
    $("fileEditor").hidden = true;
    $("filesEditorEmpty").hidden = false;
    $("filesEditorHead").hidden = true;
    $("filesEditorActions").hidden = true;
    loadFiles();
    loadSites();
  } else {
    showToast(data.detail || t("operationFailed"));
  }
};

document.addEventListener("deployly:langchange", function () {
  updateUserChip();
  refreshTopicSelects();
  renderInvites();
  if (editingSite) renderCollabList();
  if (lastEntry && !resultBox.hidden) {
    $("resultMeta").textContent = `${lastEntry.name} · ${lastEntry.file_count} ${t("files")} · ${formatSize(lastEntry.size)}`;
  }
  $("copyBtn").textContent = t("copyLink");
  $("progressLabel").textContent = t("uploading");
});

const siteSearchEl = $("siteSearch");
if (siteSearchEl) {
  siteSearchEl.addEventListener("input", renderSites);
  document.addEventListener("deployly:langchange", function () {
    siteSearchEl.placeholder = t("searchMySites");
  });
}
const siteTopicFilterEl = $("siteTopicFilter");
if (siteTopicFilterEl) {
  siteTopicFilterEl.addEventListener("change", renderSites);
}

Topics.subscribe(() => refreshTopicSelects());
Topics.load();
initUser();
