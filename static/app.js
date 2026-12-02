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

let currentUser = null;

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
    throw new Error("未登录");
  }
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

// ---------- 登录状态 ----------
async function initUser() {
  const { ok, data } = await api("/api/me");
  if (!ok) return;
  currentUser = data;

  const isAdmin = data.role === "admin";
  $("userChip").innerHTML = `${escapeHtml(data.username)}
    <span class="role-badge ${isAdmin ? "admin" : ""}">${isAdmin ? "管理员" : "用户"}</span>`;
  $("adminToggle").hidden = !isAdmin;
  $("sitesDesc").textContent = isAdmin
    ? "管理员视角：可以看到所有用户上传的站点。"
    : "这里只显示你自己上传的站点。";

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
    showError("请选择 .zip 压缩包或 .html 文件");
    return;
  }
  if (file.size > 50 * 1024 * 1024) {
    showError("文件超过 50MB 上限");
    return;
  }

  const form = new FormData();
  form.append("file", file);
  form.append("name", siteName.value.trim());
  form.append("description", $("siteDesc").value.trim());

  progressBox.hidden = false;
  progressFill.style.width = "0%";
  progressPct.textContent = "0%";
  progressLabel.textContent = "正在上传…";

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
      let msg = "上传失败";
      try { msg = JSON.parse(xhr.responseText).detail || msg; } catch (_) {}
      showError(msg);
    }
  };
  xhr.onerror = () => {
    progressBox.hidden = true;
    showError("网络错误，上传失败");
  };
  xhr.send(form);
}

function showResult(entry) {
  const url = siteUrl(entry.id);
  $("resultUrl").textContent = url;
  $("resultMeta").textContent = `${entry.name} · ${entry.file_count} 个文件 · ${formatSize(entry.size)}`;
  $("visitBtn").href = url;
  $("copyBtn").onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      $("copyBtn").textContent = "已复制 ✓";
      setTimeout(() => ($("copyBtn").textContent = "复制链接"), 1800);
    } catch (_) {
      prompt("复制下面的链接：", url);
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
  return isNaN(d) ? iso : d.toLocaleString("zh-CN", { hour12: false });
}

async function loadSites() {
  const { data: sites } = await api("/api/sites");
  const grid = $("grid");
  grid.innerHTML = "";
  $("counter").textContent = sites.length + " 个站点";
  $("empty").hidden = sites.length > 0;

  sites.forEach((site) => {
    const url = siteUrl(site.id);
    const card = document.createElement("div");
    card.className = "card";
    const owner = site.owner
      ? `<span class="owner-tag">${escapeHtml(site.owner)}</span>` : "";
    card.innerHTML = `
      <div class="thumb">
        ${site.has_index ? `<iframe src="${url}" loading="lazy" tabindex="-1" title="预览"></iframe>` : ""}
        <span class="thumb-badge">${site.has_index ? "实时预览" : "无首页"}</span>
      </div>
      <div class="card-body">
        <div class="card-title" title="${escapeHtml(site.name)}">${escapeHtml(site.name)}${owner}</div>
        <div class="card-url" title="${url}">${url}</div>
        <div class="card-meta">
          <span>${site.file_count} 文件</span><span>${formatSize(site.size)}</span>
          <span>${formatTime(site.created_at)}</span>
        </div>
        <div class="card-actions">
          <a class="btn btn-solid" href="${url}" target="_blank" rel="noopener">访问</a>
          <button class="btn btn-ghost copy-card" type="button">复制</button>
          <button class="btn delete-btn" type="button">删除</button>
        </div>
      </div>`;
    card.querySelector(".copy-card").onclick = async () => {
      try { await navigator.clipboard.writeText(url); } catch (_) { prompt("复制链接：", url); }
    };
    card.querySelector(".delete-btn").onclick = async () => {
      if (!confirm(`确定删除「${site.name}」吗？此操作不可恢复。`)) return;
      await fetch(`/api/sites/${site.id}`, { method: "DELETE" });
      loadSites();
    };
    grid.appendChild(card);
  });
}

// ---------- 管理员：用户管理 ----------
async function loadUsers() {
  const { data: users } = await api("/api/users");
  $("userCount").textContent = users.length + " 个用户";
  const list = $("userList");
  list.innerHTML = "";
  users.forEach((user) => {
    const row = document.createElement("div");
    row.className = "user-row";
    const self = user.username === currentUser.username;
    row.innerHTML = `
      <div class="user-row-info">
        <span class="user-name">${escapeHtml(user.username)}</span>
        <span class="role-badge ${user.role === "admin" ? "admin" : ""}">${user.role === "admin" ? "管理员" : "用户"}</span>
        <span class="user-date">${formatTime(user.created_at)}</span>
      </div>
      <button class="btn btn-danger ${self ? "disabled" : ""}" type="button" ${self ? "disabled" : ""}>
        ${self ? "当前账号" : "删除"}
      </button>`;
    if (!self) {
      row.querySelector("button").onclick = async () => {
        if (!confirm(`确定删除用户「${user.username}」吗？`)) return;
        const res = await api(`/api/users/${encodeURIComponent(user.username)}`, { method: "DELETE" });
        if (!res.ok) alert(res.data.detail || "删除失败");
        loadUsers();
      };
    }
    list.appendChild(row);
  });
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
    msg.textContent = "账号创建成功";
    $("createUserForm").reset();
    loadUsers();
  } else {
    msg.className = "form-msg err";
    msg.textContent = res.data.detail || "创建失败";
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
  msg.textContent = res.ok ? "密码修改成功" : res.data.detail || "修改失败";
  if (res.ok) $("changePwForm").reset();
});

initUser();
