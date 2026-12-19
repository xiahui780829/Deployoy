const $ = (id) => document.getElementById(id);
const { t, getLang } = window.DeploylyI18n;
const Topics = window.DeploylyTopics;

let currentUser = null;
let lastSites = [];
let lastUsers = [];
let invitableUsers = [];
let editingSite = null;
let currentCollabs = [];

const siteUrl = (id) => `${location.origin}/sites/${id}/`;

function topicLabel(topic) {
  return Topics.label(topic || "other");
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
  if (res.status === 403) {
    location.replace("/dashboard");
    throw new Error("Forbidden");
  }
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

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

// ---------- 登录状态 ----------
function updateUserChip() {
  if (!currentUser) return;
  $("userChip").innerHTML = `${escapeHtml(currentUser.username)}
    <span class="role-badge admin">${t("adminRole")}</span>`;
}

async function initUser() {
  const { ok, data } = await api("/api/me");
  if (!ok) return;
  if (data.role !== "admin") {
    location.replace("/dashboard");
    return;
  }
  currentUser = data;
  updateUserChip();
  $("logoutBtn").onclick = async () => {
    await fetch("/api/logout", { method: "POST" });
    location.replace("/login");
  };
  loadSites();
  loadUsers();
  loadBrand();
  loadRegistration();
  Topics.load();
}

// ---------- 注册设置 ----------
async function loadRegistration() {
  const { ok, data } = await api("/api/settings");
  if (!ok) return;
  $("allowRegistration").checked = !!data.allow_registration;
}

$("allowRegistration").addEventListener("change", async (event) => {
  const msg = $("registrationMsg");
  msg.textContent = "";
  const value = event.target.checked;
  const form = new FormData();
  form.append("allow_registration", value ? "true" : "false");
  const res = await api("/api/settings/registration", { method: "PUT", body: form });
  if (res.ok) {
    msg.className = "form-msg ok";
    msg.textContent = value ? t("registrationEnabled") : t("registrationDisabled");
    showToast(msg.textContent);
  } else {
    event.target.checked = !value;
    msg.className = "form-msg err";
    msg.textContent = res.data.detail || t("banFailed");
  }
});

// ---------- 网站品牌设定 ----------
function renderBrandPreview(title, logoUrl) {
  const name = $("brandPreviewName");
  const img = $("brandPreviewLogo");
  const letter = $("brandPreviewLetter");
  name.textContent = title || "Deployly";
  if (logoUrl) {
    img.src = logoUrl;
    img.hidden = false;
    letter.hidden = true;
  } else {
    img.hidden = true;
    letter.hidden = false;
  }
}

async function loadBrand() {
  const { data } = await api("/api/brand");
  $("brandTitleInput").value = data.site_title || "";
  renderBrandPreview(data.site_title, data.logo_url);
}

$("brandForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const msg = $("brandMsg");
  msg.className = "form-msg";
  msg.textContent = "";
  const title = $("brandTitleInput").value.trim();
  if (!title) {
    msg.className = "form-msg err";
    msg.textContent = t("brandTitleRequired");
    return;
  }
  const form = new FormData();
  form.append("site_title", title);
  const res = await api("/api/brand", { method: "PUT", body: form });
  if (!res.ok) {
    msg.className = "form-msg err";
    msg.textContent = res.data.detail || t("operationFailed");
    return;
  }
  const file = $("brandLogoInput").files[0];
  if (file) {
    const logoForm = new FormData();
    logoForm.append("logo", file);
    const logoRes = await fetch("/api/brand/logo", { method: "POST", body: logoForm });
    if (!logoRes.ok) {
      const err = await logoRes.json().catch(() => ({}));
      msg.className = "form-msg err";
      msg.textContent = err.detail || t("operationFailed");
      return;
    }
    Object.assign(res.data, await logoRes.json());
    $("brandLogoInput").value = "";
  }
  msg.className = "form-msg ok";
  msg.textContent = t("updated");
  renderBrandPreview(res.data.site_title, res.data.logo_url);
  showToast(t("updated"));
});

$("brandRemoveLogo").addEventListener("click", async () => {
  const res = await api("/api/brand/logo", { method: "DELETE" });
  if (res.ok) {
    $("brandLogoInput").value = "";
    renderBrandPreview(res.data.site_title, res.data.logo_url);
    showToast(t("brandLogoRemoved"));
  }
});

// ---------- 主题管理 ----------
function renderTopicManager() {
  const list = $("topicManagerList");
  if (!list) return;
  const topics = Topics.all();
  $("topicCount").textContent = `${topics.length} ${t("topicCountUnit")}`;
  list.innerHTML = "";
  topics.forEach((item) => {
    const row = document.createElement("div");
    row.className = "topic-manager-row";
    const name = item.builtin ? t("topic_" + item.key) : item.label;
    const badge = item.builtin
      ? `<span class="topic-manager-badge builtin">${t("topicBuiltin")}</span>`
      : `<span class="topic-manager-badge custom">${t("topicCustom")}</span>`;
    const delBtn = item.builtin
      ? `<span class="topic-manager-locked" title="${t("topicBuiltinHint")}">${t("topicNoDelete")}</span>`
      : `<button class="btn btn-danger delete-topic" type="button" data-key="${escapeHtml(item.key)}">${t("delete")}</button>`;
    row.innerHTML = `
      <span class="topic-manager-name"><span class="topic-tag topic-${Topics.cssClass(item.key)}">${escapeHtml(name)}</span>${badge}</span>
      <span class="topic-manager-key">${escapeHtml(item.key)} · ${item.count} ${t("files")}</span>
      ${delBtn}`;
    const btn = row.querySelector(".delete-topic");
    if (btn) {
      btn.onclick = async () => {
        if (!confirm(t("confirmDeleteTopic", { name }))) return;
        const res = await api(`/api/topics/${encodeURIComponent(item.key)}`, { method: "DELETE" });
        if (res.ok) {
          await Topics.load(true);
          showToast(t("topicDeleted"));
        } else {
          showToast(res.data.detail || t("operationFailed"));
        }
      };
    }
    list.appendChild(row);
  });
}

$("topicAddForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const msg = $("topicMsg");
  msg.className = "form-msg";
  msg.textContent = "";
  const form = new FormData();
  form.append("key", $("newTopicKey").value.trim());
  form.append("label", $("newTopicLabel").value.trim());
  const res = await api("/api/topics", { method: "POST", body: form });
  if (res.ok) {
    msg.className = "form-msg ok";
    msg.textContent = t("topicAdded");
    $("newTopicKey").value = "";
    $("newTopicLabel").value = "";
    await Topics.load(true);
    showToast(t("topicAdded"));
  } else {
    msg.className = "form-msg err";
    msg.textContent = res.data.detail || t("operationFailed");
  }
});

// ---------- 全站站点管理 ----------
function renderSites() {
  const grid = $("grid");
  grid.innerHTML = "";
  $("counter").textContent = `${lastSites.length} ${t("siteCount")}`;
  $("empty").hidden = lastSites.length > 0;

  lastSites.forEach((site) => {
    const url = siteUrl(site.id);
    const card = document.createElement("div");
    card.className = "card" + (site.pinned ? " pinned" : "");
    const owner = site.owner ? `<span class="owner-tag">${escapeHtml(site.owner)}</span>` : "";
    const pinBadge = site.pinned ? `<span class="pin-badge">★ ${t("pinned")}</span>` : "";
    const topicTag = `<span class="topic-tag topic-${Topics.cssClass(site.topic || "other")}">${topicLabel(site.topic)}</span>`;
    card.innerHTML = `
      <div class="thumb">
        ${site.has_index ? `<iframe src="${url}" loading="lazy" tabindex="-1" title="${t("preview")}"></iframe>` : ""}
        <span class="thumb-badge">${site.has_index ? t("preview") : t("noIndex")}</span>
      </div>
      <div class="card-body">
        <div class="card-title" title="${escapeHtml(site.name)}">${escapeHtml(site.name)}${owner}${topicTag}${pinBadge}</div>
        <div class="card-url" title="${url}">${url}</div>
        <div class="card-meta">
          <span>${site.file_count} ${t("files")}</span><span>${formatSize(site.size)}</span>
          <span>${formatTime(site.created_at)}</span>
        </div>
        ${site.updated_at ? `<div class="card-updated">${t("updatedAt")} ${formatTime(site.updated_at)}</div>` : ""}
        <div class="card-actions">
          <a class="btn btn-solid" href="${url}" target="_blank" rel="noopener">${t("visit")}</a>
          <button class="btn btn-ghost copy-card" type="button">${t("copy")}</button>
          <button class="btn btn-ghost edit-card" type="button">${t("edit")}</button>
          <button class="btn btn-ghost pin-card" type="button">${site.pinned ? t("unpin") : t("pin")}</button>
          <button class="btn delete-btn" type="button">${t("delete")}</button>
        </div>
      </div>`;
    card.querySelector(".copy-card").onclick = async () => {
      try { await navigator.clipboard.writeText(url); } catch (_) { prompt(t("copyPrompt"), url); }
    };
    card.querySelector(".edit-card").onclick = () => openEditModal(site);
    card.querySelector(".pin-card").onclick = async () => {
      const res = await api(`/api/admin/sites/${site.id}/pin`, { method: "POST" });
      if (res.ok) {
        showToast(res.data.pinned ? t("pinnedDone") : t("unpinnedDone"));
        loadSites();
      } else {
        showToast(res.data.detail || t("operationFailed"));
      }
    };
    card.querySelector(".delete-btn").onclick = async () => {
      if (!confirm(t("confirmDeleteSite", { name: site.name }))) return;
      const res = await api(`/api/sites/${site.id}`, { method: "DELETE" });
      if (res.ok) {
        loadSites();
        showToast(t("deleted"));
      }
    };
    grid.appendChild(card);
  });
}

async function loadSites() {
  const { data: sites } = await api("/api/admin/sites");
  lastSites = sites;
  renderSites();
}

// ---------- 编辑 / 协作者 ----------
async function openEditModal(site) {
  editingSite = site;
  $("editName").value = site.name || "";
  $("editDesc").value = site.description && !/^由 .+ 上传的网页项目 · \d+ 个文件$/.test(site.description)
    ? site.description : "";
  Topics.fillSelect($("editTopic"));
  $("editTopic").value = Topics.find(site.topic) ? site.topic : "other";
  $("editFile").value = "";
  $("editMsg").textContent = "";
  $("inviteMsg").textContent = "";
  $("editModal").hidden = false;
  await loadCollaborators(site.id);
  if (!invitableUsers.length) {
    const { data } = await api("/api/invitable-users");
    invitableUsers = data;
  }
  renderCollabList();
}

function closeEditModal() {
  $("editModal").hidden = true;
  editingSite = null;
}

$("editClose").onclick = closeEditModal;
$("editCancel").onclick = closeEditModal;
$("editBackdrop").onclick = closeEditModal;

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
    loadSites();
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

// ---------- 用户管理 ----------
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
        <span class="user-name ${user.banned ? "banned-name" : ""}">${escapeHtml(user.username)}</span>
        <span class="role-badge ${user.role === "admin" ? "admin" : ""}">${user.role === "admin" ? t("adminRole") : t("user")}</span>
        ${user.banned ? `<span class="banned-badge">${t("bannedBadge")}</span>` : ""}
        <span class="user-date">${formatTime(user.created_at)}</span>
      </div>
      <div class="user-row-actions">
        <button class="btn btn-ghost rename-btn" type="button">${t("rename")}</button>
        <button class="btn btn-ghost role-btn ${user.role === "admin" && self ? "disabled" : ""}" type="button"
          ${user.role === "admin" && self ? "disabled" : ""} title="${user.role === "admin" ? t("setUser") : t("setAdmin")}">
          ${user.role === "admin" ? t("setUser") : t("setAdmin")}
        </button>
        <button class="btn btn-ghost ban-btn ${self ? "disabled" : ""}" type="button" ${self ? "disabled" : ""}>
          ${user.banned ? t("unban") : t("ban")}
        </button>
        <button class="btn btn-danger delete-btn ${self ? "disabled" : ""}" type="button" ${self ? "disabled" : ""}>
          ${self ? t("currentAccount") : t("delete")}
        </button>
      </div>`;
    row.querySelector(".rename-btn").onclick = async () => {
      const input = prompt(t("renamePrompt"), user.username);
      if (input === null) return;
      const newName = input.trim();
      if (!newName || newName === user.username) return;
      const form = new FormData();
      form.append("new_username", newName);
      const res = await api(`/api/users/${encodeURIComponent(user.username)}`, { method: "PUT", body: form });
      if (res.ok) {
        if (self) { currentUser.username = res.data.username; updateUserChip(); }
        invitableUsers = [];
        showToast(t("renamed"));
        loadUsers();
        loadSites();
      } else {
        showToast(res.data.detail || t("renameFailed"));
      }
    };
    const canChangeRole = !(user.role === "admin" && self);
    if (canChangeRole) {
      row.querySelector(".role-btn").onclick = async () => {
        const nextRole = user.role === "admin" ? "user" : "admin";
        const confirmKey = nextRole === "admin" ? "confirmSetAdmin" : "confirmSetUser";
        if (!confirm(t(confirmKey, { name: user.username }))) return;
        const form = new FormData();
        form.append("role", nextRole);
        const res = await api(`/api/users/${encodeURIComponent(user.username)}/role`, { method: "PUT", body: form });
        if (res.ok) {
          showToast(t("roleUpdated"));
          loadUsers();
          loadSites();
        } else {
          showToast(res.data.detail || t("roleUpdateFailed"));
        }
      };
    }
    if (!self) {
      const banBtn = row.querySelector(".ban-btn");
      banBtn.onclick = async () => {
        const nextBanned = !user.banned;
        const confirmKey = nextBanned ? "confirmBan" : "confirmUnban";
        if (!confirm(t(confirmKey, { name: user.username }))) return;
        const form = new FormData();
        form.append("banned", nextBanned ? "true" : "false");
        const res = await api(`/api/users/${encodeURIComponent(user.username)}/ban`, { method: "PUT", body: form });
        if (res.ok) {
          showToast(nextBanned ? t("banned") : t("unbanned"));
          loadUsers();
          loadSites();
        } else {
          showToast(res.data.detail || t("banFailed"));
        }
      };
      row.querySelector(".delete-btn").onclick = async () => {
        if (!confirm(t("confirmDeleteUser", { name: user.username }))) return;
        const res = await api(`/api/users/${encodeURIComponent(user.username)}`, { method: "DELETE" });
        if (!res.ok) alert(res.data.detail || t("deleteFailed"));
        loadUsers();
        loadSites();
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
    invitableUsers = [];
  } else {
    msg.className = "form-msg err";
    msg.textContent = res.data.detail || t("createFailed");
  }
});

document.addEventListener("deployly:langchange", function () {
  updateUserChip();
  renderSites();
  renderUsers();
  if (editingSite) renderCollabList();
  loadBrand();
  renderTopicManager();
});

Topics.subscribe(() => {
  if (editingSite) Topics.fillSelect($("editTopic"));
  renderSites();
  renderTopicManager();
});

initUser();
