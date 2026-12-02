const form = document.getElementById("loginForm");
const errorBox = document.getElementById("loginError");
const button = form.querySelector("button");

// 已登录用户直接回到主页
fetch("/api/me").then((res) => {
  if (res.ok) location.replace("/dashboard");
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorBox.hidden = true;
  button.disabled = true;
  button.textContent = "登录中…";

  const data = new FormData(form);
  try {
    const res = await fetch("/api/login", { method: "POST", body: data });
    if (res.ok) {
      location.replace("/dashboard");
      return;
    }
    let message = "登录失败";
    try {
      message = (await res.json()).detail || message;
    } catch (_) {}
    errorBox.textContent = message;
    errorBox.hidden = false;
  } catch (_) {
    errorBox.textContent = "网络错误，请稍后再试";
    errorBox.hidden = false;
  } finally {
    button.disabled = false;
    button.textContent = "登录";
  }
});
