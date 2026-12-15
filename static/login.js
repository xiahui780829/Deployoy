const form = document.getElementById("loginForm");
const errorBox = document.getElementById("loginError");
const button = form.querySelector("button");
const { t } = window.DeploylyI18n;

// 已登录用户直接回到管理后台
fetch("/api/me").then((res) => {
  if (res.ok) location.replace("/dashboard");
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorBox.hidden = true;
  button.disabled = true;
  button.textContent = t("loggingIn");

  const data = new FormData(form);
  try {
    const res = await fetch("/api/login", { method: "POST", body: data });
    if (res.ok) {
      location.replace("/dashboard");
      return;
    }
    let message = t("loginFailed");
    try {
      const body = await res.json();
      // 403 表示账号被封号，显示本地化提示而非后端原文
      message = res.status === 403 ? t("accountBanned") : (body.detail || message);
    } catch (_) {
      if (res.status === 403) message = t("accountBanned");
    }
    errorBox.classList.toggle("banned", res.status === 403);
    errorBox.textContent = message;
    errorBox.hidden = false;
  } catch (_) {
    errorBox.textContent = t("networkError");
    errorBox.hidden = false;
  } finally {
    button.disabled = false;
    button.textContent = t("loginBtn");
  }
});
