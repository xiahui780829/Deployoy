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
      message = (await res.json()).detail || message;
    } catch (_) {}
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
