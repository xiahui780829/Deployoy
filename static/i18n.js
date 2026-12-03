(function () {
  const DICT = {
    zh: {
      langToggle: "EN",
      // 公开浏览页
      galleryTitle: "projects",
      gallerySub: "大家做的网页项目 · 点进去看看",
      navLogin: "登录",
      navDashboard: "管理后台",
      galleryEmpty: "还没有人上传项目",
      enter: "进入 →",
      autoDesc: "由 {owner} 上传的网页项目 · {count}",
      // 登录页
      loginTitle: "登录",
      loginDesc: "只有登录后的用户才能上传和部署网站。本平台不开放自助注册。",
      username: "用户名",
      password: "密码",
      loginBtn: "登录",
      loggingIn: "登录中…",
      loginHint: "账号由管理员创建。",
      needAccount: "如需账号，请联系",
      admin: "管理员",
      adminRole: "管理员",
      browsePublic: "先逛逛公开项目 →",
      networkError: "网络错误，请稍后再试",
      loginFailed: "登录失败",
      // 管理后台
      browse: "逛逛广场",
      user: "用户",
      logout: "退出登录",
      eyebrow: "无需配置 · 秒级部署",
      hero1: "把项目拖进来",
      hero2: "链接马上就能用",
      heroSub: "上传一个 ZIP 压缩包或单个 HTML 文件，系统会自动解包、部署，并生成一个可直接访问的网址。",
      heroSubShort: "本地静态站点部署服务",
      dropTitle: "拖拽项目到此处",
      dropDesc: "支持 .zip 压缩包或单个 .html 文件，最大 50MB",
      siteNamePh: "站点名称（可选，默认取文件名）",
      siteDescPh: "项目简介（可选，会显示在公开浏览页）",
      pickFile: "选择文件",
      dropHint: "松开鼠标即可上传",
      uploading: "正在上传…",
      deploySuccess: "部署成功！你的网站已经上线",
      copyLink: "复制链接",
      copied: "已复制 ✓",
      visitSite: "访问网站 ↗",
      sitesTitle: "已部署的站点",
      sitesDescAdmin: "管理员视角：可以看到所有用户上传的站点。",
      sitesDescUser: "这里只显示你自己上传的站点。",
      emptySites: "还没有站点，上传第一个项目吧",
      adminTitle: "用户管理",
      adminDesc: "只有管理员创建的账号才能登录。普通用户只能看到自己的站点。",
      siteCount: "个站点",
      userCount: "个用户",
      createAccount: "创建账号",
      usernamePh: "例如：zhangsan",
      passwordPh: "至少 6 位",
      role: "角色",
      normalUser: "普通用户",
      created: "账号创建成功",
      accountList: "账号列表",
      currentAccount: "当前账号",
      delete: "删除",
      settingsTitle: "账户设置",
      settingsDesc: "修改自己的登录密码，修改后当前会话仍然有效。",
      currentPw: "当前密码",
      newPw: "新密码",
      changePw: "修改密码",
      pwChanged: "密码修改成功",
      visit: "访问",
      copy: "复制",
      files: "个文件",
      file: "个文件",
      preview: "实时预览",
      noIndex: "无首页",
      confirmDeleteSite: "确定删除「{name}」吗？此操作不可恢复。",
      confirmDeleteUser: "确定删除用户「{name}」吗？",
      errFileType: "请选择 .zip 压缩包或 .html 文件",
      errTooLarge: "文件超过 50MB 上限",
      errUpload: "上传失败",
      errNetwork: "网络错误，上传失败",
      copyPrompt: "复制下面的链接：",
      createFailed: "创建失败",
      deleteFailed: "删除失败",
      changeFailed: "修改失败",
    },
    en: {
      langToggle: "中文",
      galleryTitle: "projects",
      gallerySub: "Web projects by everyone · click to explore",
      navLogin: "Log in",
      navDashboard: "Dashboard",
      galleryEmpty: "No projects have been uploaded yet",
      enter: "Open →",
      autoDesc: "Uploaded by {owner} · {count}",
      loginTitle: "Log in",
      loginDesc: "Only signed-in users can upload and deploy. There is no public registration.",
      username: "Username",
      password: "Password",
      loginBtn: "Log in",
      loggingIn: "Logging in…",
      loginHint: "Accounts are created by an administrator.",
      needAccount: "Need an account? Contact the",
      admin: "administrator",
      adminRole: "Admin",
      browsePublic: "Browse public projects →",
      networkError: "Network error. Please try again.",
      loginFailed: "Login failed",
      browse: "Explore",
      user: "User",
      logout: "Log out",
      eyebrow: "No config · Deploy in seconds",
      hero1: "Drop your project here",
      hero2: "Get a live link instantly",
      heroSub: "Upload a ZIP archive or a single HTML file. We unpack and deploy it automatically, then give you a public URL.",
      heroSubShort: "Static site hosting",
      dropTitle: "Drag your project here",
      dropDesc: "Supports .zip archives or a single .html file, up to 50MB",
      siteNamePh: "Site name (optional, defaults to file name)",
      siteDescPh: "Short description (optional, shown on the public gallery)",
      pickFile: "Choose file",
      dropHint: "Release to upload",
      uploading: "Uploading…",
      deploySuccess: "Deployed! Your site is now live",
      copyLink: "Copy link",
      copied: "Copied ✓",
      visitSite: "Visit site ↗",
      sitesTitle: "Deployed sites",
      sitesDescAdmin: "Admin view: all sites uploaded by every user.",
      sitesDescUser: "Only your own uploaded sites are shown here.",
      emptySites: "No sites yet — upload your first project",
      adminTitle: "User management",
      adminDesc: "Only administrator-created accounts can log in. Regular users only see their own sites.",
      siteCount: "sites",
      userCount: "users",
      createAccount: "Create account",
      usernamePh: "e.g. johndoe",
      passwordPh: "at least 6 characters",
      role: "Role",
      normalUser: "Regular user",
      created: "Account created",
      accountList: "Accounts",
      currentAccount: "Current account",
      delete: "Delete",
      settingsTitle: "Account settings",
      settingsDesc: "Change your own password. Your current session stays valid.",
      currentPw: "Current password",
      newPw: "New password",
      changePw: "Change password",
      pwChanged: "Password changed",
      visit: "Visit",
      copy: "Copy",
      files: "files",
      file: "file",
      preview: "Live preview",
      noIndex: "No homepage",
      confirmDeleteSite: "Delete \"{name}\"? This cannot be undone.",
      confirmDeleteUser: "Delete user \"{name}\"?",
      errFileType: "Please select a .zip archive or .html file",
      errTooLarge: "File exceeds the 50MB limit",
      errUpload: "Upload failed",
      errNetwork: "Network error, upload failed",
      copyPrompt: "Copy this link:",
      createFailed: "Failed to create",
      deleteFailed: "Failed to delete",
      changeFailed: "Failed to change password",
    },
  };

  const STORAGE_KEY = "deployly_lang";
  let lang = localStorage.getItem(STORAGE_KEY) || "zh";
  if (!DICT[lang]) lang = "zh";

  function t(key, vars) {
    let value = (DICT[lang] || DICT.zh)[key];
    if (value === undefined) value = (DICT.zh)[key] !== undefined ? DICT.zh[key] : key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        value = value.replaceAll("{" + k + "}", vars[k]);
      });
    }
    return value;
  }

  function apply(root) {
    const scope = root || document;
    scope.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    scope.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      el.placeholder = t(el.dataset.i18nPh);
    });
    scope.querySelectorAll("[data-i18n-toggle]").forEach((el) => {
      el.textContent = t("langToggle");
    });
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  }

  function setLang(next) {
    lang = next === "en" ? "en" : "zh";
    localStorage.setItem(STORAGE_KEY, lang);
    apply();
    document.dispatchEvent(new CustomEvent("deployly:langchange", { detail: lang }));
  }

  function getLang() {
    return lang;
  }

  document.addEventListener("DOMContentLoaded", function () {
    apply();
    document.querySelectorAll("[data-i18n-toggle]").forEach((el) => {
      el.addEventListener("click", function () {
        setLang(lang === "zh" ? "en" : "zh");
      });
    });
  });

  window.DeploylyI18n = { t, apply, setLang, getLang };
})();
