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

let currentUser = null;
let lastSites = [];
let lastUsers = [];
let lastEntry = null;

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
async function api(url, options) {
  const res = await fetch(url, options);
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
  $("sitesDesc").textContent = isAdmin ? t("sitesDescAdmin") : t("sitesDescUser");
}

async function initUser() {
  const { ok, data } = await api("/api/me");
  if (!ok) return;
  currentUser = data;
  updateUserChip();
  $("adminToggle").hidden = data.role !== "admin";

  $("logoutBtn").onclick = async () => {
    await fetch("/api/logout", { method: "POST" });
    location.replace("/login");
  };

  $("adminToggle").onclick = () => {
    const panel = $("adminPanel");
    panel.hidden = !panel.hidden;
    if (!panel.hidden) loadUsers();
  };

  loadSites();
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
  const d = new Date(iso.replace("T", " "));
  const locale = getLang() === "en" ? "en-US" : getLang() === "zh-TW" ? "zh-TW" : "zh-CN";
  return isNaN(d) ? iso : d.toLocaleString(locale, { hour12: false });
}

function renderSites() {
  const grid = $("grid");
  grid.innerHTML = "";
  $("counter").textContent = `${lastSites.length} ${t("siteCount")}`;
  $("empty").hidden = lastSites.length > 0;

  lastSites.forEach((site) => {
    const url = siteUrl(site.id);
    const card = document.createElement("div");
    card.className = "card";
    const owner = site.owner
      ? `<span class="owner-tag">${escapeHtml(site.owner)}</span>` : "";
    card.innerHTML = `
      <div class="thumb">
        ${site.has_index ? `<iframe src="${url}" loading="lazy" tabindex="-1" title="${t("preview")}"></iframe>` : ""}
        <span class="thumb-badge">${site.has_index ? t("preview") : t("noIndex")}</span>
      </div>
      <div class="card-body">
        <div class="card-title" title="${escapeHtml(site.name)}">${escapeHtml(site.name)}${owner}</div>
        <div class="card-url" title="${url}">${url}</div>
        <div class="card-meta">
          <span>${site.file_count} ${t("files")}</span><span>${formatSize(site.size)}</span>
          <span>${formatTime(site.created_at)}</span>
        </div>
        <div class="card-actions">
          <a class="btn btn-solid" href="${url}" target="_blank" rel="noopener">${t("visit")}</a>
          <button class="btn btn-ghost copy-card" type="button">${t("copy")}</button>
          <button class="btn delete-btn" type="button">${t("delete")}</button>
        </div>
      </div>`;
    card.querySelector(".copy-card").onclick = async () => {
      try { await navigator.clipboard.writeText(url); } catch (_) { prompt(t("copyPrompt"), url); }
    };
    card.querySelector(".delete-btn").onclick = async () => {
      if (!confirm(t("confirmDeleteSite", { name: site.name }))) return;
      await fetch(`/api/sites/${site.id}`, { method: "DELETE" });
      loadSites();
    };
    grid.appendChild(card);
  });
}

async function loadSites() {
  const { data: sites } = await api("/api/sites");
  lastSites = sites;
  renderSites();
}

// ---------- 管理员：用户管理 ----------
function renderUsers() {
  $("userCount").textContent = `${lastUsers.length} ${t("userCount")}`;
  const list = $("userList");
  list.innerHTML = "";
  lastUsers.forEach((user) => {
    const row = document.createElement("div");
    row.className = "user-row";
    const self = user.username === currentUser.username;
    row.innerHTML = `
      <div class="user-row-info">
        <span class="user-name">${escapeHtml(user.username)}</span>
        <span class="role-badge ${user.role === "admin" ? "admin" : ""}">${user.role === "admin" ? t("adminRole") : t("user")}</span>
        <span class="user-date">${formatTime(user.created_at)}</span>
      </div>
      <button class="btn btn-danger ${self ? "disabled" : ""}" type="button" ${self ? "disabled" : ""}>
        ${self ? t("currentAccount") : t("delete")}
      </button>`;
    if (!self) {
      row.querySelector("button").onclick = async () => {
        if (!confirm(t("confirmDeleteUser", { name: user.username }))) return;
        const res = await api(`/api/users/${encodeURIComponent(user.username)}`, { method: "DELETE" });
        if (!res.ok) alert(res.data.detail || t("deleteFailed"));
        loadUsers();
      };
    }
    list.appendChild(row);
  });
}

async function loadUsers() {
  const { data: users } = await api("/api/users");
  lastUsers = users;
  renderUsers();
}

$("createUserForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const msg = $("createUserMsg");
  msg.textContent = "";
  const form = new FormData();
  form.append("username", $("newUsername").value);
  form.append("password", $("newPassword").value);
  form.append("role", $("newRole").value);
  const res = await api("/api/users", { method: "POST", body: form });
  if (res.ok) {
    msg.className = "form-msg ok";
    msg.textContent = t("created");
    $("createUserForm").reset();
    loadUsers();
  } else {
    msg.className = "form-msg err";
    msg.textContent = res.data.detail || t("createFailed");
  }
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

document.addEventListener("deployly:langchange", function () {
  updateUserChip();
  renderSites();
  if (lastUsers.length) renderUsers();
  if (lastEntry && !resultBox.hidden) {
    $("resultMeta").textContent = `${lastEntry.name} · ${lastEntry.file_count} ${t("files")} · ${formatSize(lastEntry.size)}`;
  }
  $("copyBtn").textContent = t("copyLink");
  $("progressLabel").textContent = t("uploading");
});

initUser();
