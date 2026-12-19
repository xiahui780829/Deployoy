const form = document.getElementById("loginForm");
const errorBox = document.getElementById("loginError");
const button = form.querySelector("button");
const { t } = window.DeploylyI18n;

// 已登录用户直接回到管理后台
fetch("/api/me").then((res) => {
  if (res.ok) location.replace("/dashboard");
});

// 依站点设置决定是否显示注册入口
const registerEntry = document.getElementById("registerEntry");
const registerForm = document.getElementById("registerForm");
let cfgAllowRegistration = false;
fetch("/api/settings")
  .then((res) => (res.ok ? res.json() : null))
  .then((cfg) => {
    cfgAllowRegistration = !!(cfg && cfg.allow_registration);
    if (cfgAllowRegistration) {
      registerEntry.hidden = false;
      document.getElementById("loginHint").hidden = true;
    }
  })
  .catch(() => {});

const loginHeading = document.querySelector(".login-card h1");
const loginDesc = document.querySelector(".login-card > p");

document.getElementById("showRegister").addEventListener("click", () => {
  form.hidden = true;
  registerForm.hidden = false;
  registerEntry.hidden = true;
  loginHeading.hidden = true;
  loginDesc.hidden = true;
  document.getElementById("registerError").hidden = true;
});
document.getElementById("backToLogin").addEventListener("click", () => {
  registerForm.hidden = true;
  form.hidden = false;
  loginHeading.hidden = false;
  loginDesc.hidden = false;
  if (cfgAllowRegistration) registerEntry.hidden = false;
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const regError = document.getElementById("registerError");
  const regBtn = registerForm.querySelector('button[type="submit"]');
  regError.hidden = true;
  regBtn.disabled = true;
  const data = new FormData(registerForm);
  try {
    const res = await fetch("/api/register", { method: "POST", body: data });
    if (res.ok) {
      // 注册成功后用新账号密码自动登录
      const cred = new FormData();
      cred.append("username", data.get("username"));
      cred.append("password", data.get("password"));
      const auth = await fetch("/api/login", { method: "POST", body: cred });
      if (auth.ok) {
        location.replace("/dashboard");
        return;
      }
      // 自动登录失败则回到登录页，预填用户名
      registerForm.hidden = true;
      form.hidden = false;
      loginHeading.hidden = false;
      loginDesc.hidden = false;
      if (cfgAllowRegistration) registerEntry.hidden = false;
      form.querySelector('[name="username"]').value = data.get("username");
      errorBox.textContent = t("registerSuccessLogin");
      errorBox.hidden = false;
      return;
    }
    let message = t("registerFailed");
    try {
      message = (await res.json()).detail || message;
    } catch (_) {}
    regError.textContent = message;
    regError.hidden = false;
  } catch (_) {
    regError.textContent = t("networkError");
    regError.hidden = false;
  } finally {
    regBtn.disabled = false;
  }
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
