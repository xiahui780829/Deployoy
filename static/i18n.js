(function () {
  const DICT = {
    zh: {
      langToggle: "简体",
      langTitle: "点击切换语言（简体 → 繁體 → English）",
      langMenuTitle: "切换语言",
      themeToggleTitle: "切换浅色 / 深色背景",
      themeToDark: "切换到深色背景",
      themeToLight: "切换到浅色背景",
      // 公开浏览页
      galleryTitle: "projects",
      gallerySub: "大家做的网页项目 · 点进去看看",
      navLogin: "登录",
      navDashboard: "管理后台",
      galleryEmpty: "还没有人上传项目",
      searchPlaceholder: "搜索项目名称、简介或作者…",
      searchMySites: "搜索我的站点…",
      pinned: "置顶",
      pin: "置顶",
      unpin: "取消置顶",
      pinnedDone: "已置顶，项目将显示在广场最前",
      unpinnedDone: "已取消置顶",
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
      siteName: "站点名称",
      siteDescLabel: "项目简介",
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
      brandTitle: "网站品牌",
      brandDesc: "自定义网站名称与 Logo，保存后全站所有页面即时生效。",
      brandSiteTitle: "网站标题",
      brandTitlePh: "网站名称",
      brandLogoLabel: "网站 Logo（可选，png/jpg/gif/webp/svg，最大 2MB）",
      brandRemoveLogo: "移除 Logo",
      brandTitleRequired: "网站标题不能为空",
      brandLogoRemoved: "Logo 已移除",
      topicManagerTitle: "主题管理",
      topicManagerDesc: "添加或删除站点主题分类，变更会同步到全站的上传与筛选选单。",
      topicCountUnit: "个主题",
      topicBuiltin: "内置",
      topicBuiltinHint: "内置主题不可删除",
      topicNoDelete: "不可删除",
      topicCustom: "自定义",
      topicKeyLabel: "主题标识（英文）",
      topicKeyPh: "例如：music",
      topicNameLabel: "主题名称",
      topicNamePh: "例如：音乐",
      topicAdd: "添加主题",
      topicAdded: "主题已添加",
      topicDeleted: "主题已删除",
      confirmDeleteTopic: "确定删除主题「{name}」？使用该主题的站点将改为「其他」。",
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
      rename: "改名",
      renamePrompt: "输入新用户名（1-32 位）：",
      renamed: "用户名已修改",
      renameFailed: "修改失败",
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
      topicLabel: "主题分类",
      filterTopic: "按主题筛选",
      allTopics: "全部主题",
      topic_game: "游戏",
      topic_tool: "工具",
      topic_blog: "博客",
      topic_portfolio: "作品集",
      topic_education: "教育",
      topic_business: "商业",
      topic_other: "其他",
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
      // 协作编辑
      invitesTitle: "待处理的邀请",
      invitesDesc: "其他用户邀请你一起编辑他们的站点。",
      noInvites: "暂无邀请",
      invitedBy: "邀请人",
      accept: "接受邀请",
      decline: "拒绝",
      inviteAccepted: "已加入协作",
      inviteDeclined: "已拒绝邀请",
      sitesDescCollab: "这里显示你拥有的，以及被邀请协作的站点。",
      edit: "编辑",
      collaborators: "协作管理",
      editSite: "编辑站点",
      editSiteDesc: "更新站点文件、名称和简介。更新后访问链接不变。",
      replaceFile: "替换文件（可选，不传则保留原文件）",
      filesManager: "文件管理",
      tabBasic: "基本信息",
      tabFiles: "文件管理",
      filesManagerDesc: "直接在线查看、编辑、新建或删除站点文件，保存后立即生效。",
      fileList: "文件列表",
      newFile: "+ 新建",
      newFilePrompt: "输入新文件路径（如 new-page.html 或 css/style.css）：",
      selectFileHint: "从左侧选择一个文件开始编辑",
      deleteFile: "删除文件",
      saveFile: "保存文件",
      fileSaved: "文件已保存，网站已更新",
      fileCreated: "文件已创建",
      fileDeleted: "文件已删除，网站已更新",
      confirmDeleteFile: "确定删除文件「{name}」吗？此操作不可恢复。",
      saving: "正在保存…",
      noFiles: "站点还没有文件",
      binaryFileHint: "此文件类型不支持在线编辑，请通过上传 ZIP 替换",
      operationFailed: "操作失败",
      save: "保存更改",
      cancel: "取消",
      updated: "站点已更新",
      owner: "所有者",
      collabList: "协作者",
      noCollabs: "还没有协作者",
      inviteUser: "邀请用户",
      inviteUserPh: "输入用户名",
      sendInvite: "发送邀请",
      inviteSent: "邀请已发送，等待对方接受",
      removeCollab: "移除协作",
      confirmRemoveCollab: "确定移除协作者「{name}」吗？",
      invitedBadge: "协作中",
      updatedAt: "更新于",
      errInviteSelf: "不能邀请自己",
      noUsersToInvite: "没有其他可邀请的用户",
      errUserNotFound: "用户不存在",
      navAdmin: "后台管理",
      backDashboard: "返回工作台",
      adminEyebrow: "管理员控制台",
      adminHero1: "全站管理",
      adminHero2: "一目了然",
      adminHeroSub: "在这里管理所有用户上传的站点与账号。只有管理员可以访问本页面。",
      allSitesTitle: "全站站点",
      allSitesDesc: "所有用户上传的站点都在这里，管理员可编辑或删除。",
      deleted: "已删除",
      openSourceLink: "本网站是开源项目 · 在 GitHub 查看源码",
    },
    "zh-TW": {
      langToggle: "繁體",
      langTitle: "點擊切換語言（繁體 → English → 简体）",
      langMenuTitle: "切換語言",
      themeToggleTitle: "切換淺色 / 深色背景",
      themeToDark: "切換到深色背景",
      themeToLight: "切換到淺色背景",
      // 公开浏览页
      galleryTitle: "projects",
      gallerySub: "大家做的網頁專案 · 點進去看看",
      navLogin: "登入",
      navDashboard: "管理後台",
      galleryEmpty: "還沒有人上傳專案",
      searchPlaceholder: "搜尋專案名稱、簡介或作者…",
      searchMySites: "搜尋我的網站…",
      pinned: "置頂",
      pin: "置頂",
      unpin: "取消置頂",
      pinnedDone: "已置頂，專案將顯示在廣場最前",
      unpinnedDone: "已取消置頂",
      enter: "進入 →",
      autoDesc: "由 {owner} 上傳的網頁專案 · {count}",
      // 登录页
      loginTitle: "登入",
      loginDesc: "只有登入後的使用者才能上傳和部署網站。本平台不開放自助註冊。",
      username: "使用者名稱",
      password: "密碼",
      loginBtn: "登入",
      loggingIn: "登入中…",
      loginHint: "帳號由管理員建立。",
      needAccount: "如需帳號，請聯絡",
      admin: "管理員",
      adminRole: "管理員",
      browsePublic: "先逛逛公開專案 →",
      networkError: "網路錯誤，請稍後再試",
      loginFailed: "登入失敗",
      // 管理后台
      browse: "逛逛廣場",
      user: "使用者",
      logout: "登出",
      eyebrow: "無需設定 · 秒級部署",
      hero1: "把專案拖進來",
      hero2: "連結馬上就能用",
      heroSub: "上傳一個 ZIP 壓縮檔或單一 HTML 檔案，系統會自動解壓縮、部署，並產生一個可直接存取的網址。",
      heroSubShort: "本機靜態網站部署服務",
      dropTitle: "拖曳專案到此處",
      dropDesc: "支援 .zip 壓縮檔或單一 .html 檔案，最大 50MB",
      siteName: "網站名稱",
      siteDescLabel: "專案簡介",
      siteNamePh: "網站名稱（選填，預設為檔案名稱）",
      siteDescPh: "專案簡介（選填，會顯示在公開瀏覽頁）",
      pickFile: "選擇檔案",
      dropHint: "放開滑鼠即可上傳",
      uploading: "正在上傳…",
      deploySuccess: "部署成功！你的網站已經上線",
      copyLink: "複製連結",
      copied: "已複製 ✓",
      visitSite: "造訪網站 ↗",
      sitesTitle: "已部署的網站",
      sitesDescAdmin: "管理員視角：可以看到所有使用者上傳的網站。",
      sitesDescUser: "這裡只顯示你自己上傳的網站。",
      emptySites: "還沒有網站，上傳第一個專案吧",
      adminTitle: "使用者管理",
      adminDesc: "只有管理員建立的帳號才能登入。一般使用者只能看到自己的網站。",
      brandTitle: "網站品牌",
      brandDesc: "自訂網站名稱與 Logo，儲存後全站所有頁面立即生效。",
      brandSiteTitle: "網站標題",
      brandTitlePh: "網站名稱",
      brandLogoLabel: "網站 Logo（選填，png/jpg/gif/webp/svg，最大 2MB）",
      brandRemoveLogo: "移除 Logo",
      brandTitleRequired: "網站標題不能為空",
      brandLogoRemoved: "Logo 已移除",
      topicManagerTitle: "主題管理",
      topicManagerDesc: "新增或刪除網站主題分類，變更會同步到全站的上傳與篩選選單。",
      topicCountUnit: "個主題",
      topicBuiltin: "內建",
      topicBuiltinHint: "內建主題不可刪除",
      topicNoDelete: "不可刪除",
      topicCustom: "自訂",
      topicKeyLabel: "主題識別（英文）",
      topicKeyPh: "例如：music",
      topicNameLabel: "主題名稱",
      topicNamePh: "例如：音樂",
      topicAdd: "新增主題",
      topicAdded: "主題已新增",
      topicDeleted: "主題已刪除",
      confirmDeleteTopic: "確定刪除主題「{name}」？使用該主題的網站將改為「其他」。",
      siteCount: "個網站",
      userCount: "個使用者",
      createAccount: "建立帳號",
      usernamePh: "例如：zhangsan",
      passwordPh: "至少 6 位",
      role: "角色",
      normalUser: "一般使用者",
      created: "帳號建立成功",
      accountList: "帳號列表",
      currentAccount: "目前帳號",
      rename: "改名",
      renamePrompt: "輸入新使用者名稱（1-32 位）：",
      renamed: "使用者名稱已修改",
      renameFailed: "修改失敗",
      delete: "刪除",
      settingsTitle: "帳戶設定",
      settingsDesc: "修改自己的登入密碼，修改後目前工作階段仍然有效。",
      currentPw: "目前密碼",
      newPw: "新密碼",
      changePw: "修改密碼",
      pwChanged: "密碼修改成功",
      visit: "造訪",
      copy: "複製",
      files: "個檔案",
      file: "個檔案",
      preview: "即時預覽",
      noIndex: "無首頁",
      topicLabel: "主題分類",
      filterTopic: "依主題篩選",
      allTopics: "全部主題",
      topic_game: "遊戲",
      topic_tool: "工具",
      topic_blog: "部落格",
      topic_portfolio: "作品集",
      topic_education: "教育",
      topic_business: "商業",
      topic_other: "其他",
      confirmDeleteSite: "確定刪除「{name}」嗎？此操作無法復原。",
      confirmDeleteUser: "確定刪除使用者「{name}」嗎？",
      errFileType: "請選擇 .zip 壓縮檔或 .html 檔案",
      errTooLarge: "檔案超過 50MB 上限",
      errUpload: "上傳失敗",
      errNetwork: "網路錯誤，上傳失敗",
      copyPrompt: "複製下面的連結：",
      createFailed: "建立失敗",
      deleteFailed: "刪除失敗",
      changeFailed: "修改失敗",
      // 協作編輯
      invitesTitle: "待處理的邀請",
      invitesDesc: "其他使用者邀請你一起編輯他們的網站。",
      noInvites: "暫無邀請",
      invitedBy: "邀請人",
      accept: "接受邀請",
      decline: "拒絕",
      inviteAccepted: "已加入協作",
      inviteDeclined: "已拒絕邀請",
      sitesDescCollab: "這裡顯示你擁有的，以及被邀請協作的網站。",
      edit: "編輯",
      collaborators: "協作管理",
      editSite: "編輯網站",
      editSiteDesc: "更新網站檔案、名稱和簡介。更新後存取連結不變。",
      replaceFile: "替換檔案（選填，不上傳則保留原檔案）",
      filesManager: "檔案管理",
      tabBasic: "基本資訊",
      tabFiles: "檔案管理",
      filesManagerDesc: "直接線上查看、編輯、新增或刪除網站檔案，儲存後立即生效。",
      fileList: "檔案列表",
      newFile: "+ 新增",
      newFilePrompt: "輸入新檔案路徑（如 new-page.html 或 css/style.css）：",
      selectFileHint: "從左側選擇一個檔案開始編輯",
      deleteFile: "刪除檔案",
      saveFile: "儲存檔案",
      fileSaved: "檔案已儲存，網站已更新",
      fileCreated: "檔案已建立",
      fileDeleted: "檔案已刪除，網站已更新",
      confirmDeleteFile: "確定刪除檔案「{name}」嗎？此操作無法復原。",
      saving: "正在儲存…",
      noFiles: "網站還沒有檔案",
      binaryFileHint: "此檔案類型不支援線上編輯，請透過上傳 ZIP 替換",
      operationFailed: "操作失敗",
      save: "儲存變更",
      cancel: "取消",
      updated: "網站已更新",
      owner: "所有者",
      collabList: "協作者",
      noCollabs: "還沒有協作者",
      inviteUser: "邀請使用者",
      inviteUserPh: "輸入使用者名稱",
      sendInvite: "發送邀請",
      inviteSent: "邀請已發送，等待對方接受",
      removeCollab: "移除協作",
      confirmRemoveCollab: "確定移除協作者「{name}」嗎？",
      invitedBadge: "協作中",
      updatedAt: "更新於",
      errInviteSelf: "不能邀請自己",
      noUsersToInvite: "沒有其他可邀請的使用者",
      errUserNotFound: "使用者不存在",
      navAdmin: "管理後台",
      backDashboard: "返回工作台",
      adminEyebrow: "管理員控制台",
      adminHero1: "全站管理",
      adminHero2: "一目了然",
      adminHeroSub: "在這裡管理所有使用者上傳的網站與帳號。只有管理員可以存取本頁面。",
      allSitesTitle: "全站網站",
      allSitesDesc: "所有使用者上傳的網站都在這裡，管理員可編輯或刪除。",
      deleted: "已刪除",
      openSourceLink: "本網站是開源專案 · 在 GitHub 查看原始碼",
    },
    en: {
      langToggle: "EN",
      langTitle: "Click to switch language (English → 简体 → 繁體)",
      langMenuTitle: "Language",
      themeToggleTitle: "Switch light / dark theme",
      themeToDark: "Switch to dark theme",
      themeToLight: "Switch to light theme",
      galleryTitle: "projects",
      gallerySub: "Web projects by everyone · click to explore",
      navLogin: "Log in",
      navDashboard: "Dashboard",
      galleryEmpty: "No projects have been uploaded yet",
      searchPlaceholder: "Search projects by name, description or author…",
      searchMySites: "Search my sites…",
      pinned: "Pinned",
      pin: "Pin",
      unpin: "Unpin",
      pinnedDone: "Pinned — this project now appears first",
      unpinnedDone: "Unpinned",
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
      siteName: "Site name",
      siteDescLabel: "Description",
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
      brandTitle: "Site branding",
      brandDesc: "Customize the site name and logo; changes apply across all pages instantly.",
      brandSiteTitle: "Site title",
      brandTitlePh: "Site name",
      brandLogoLabel: "Site logo (optional, png/jpg/gif/webp/svg, max 2MB)",
      brandRemoveLogo: "Remove logo",
      brandTitleRequired: "Site title cannot be empty",
      brandLogoRemoved: "Logo removed",
      topicManagerTitle: "Topic management",
      topicManagerDesc: "Add or remove site topic categories; changes sync to upload and filter menus site-wide.",
      topicCountUnit: "topics",
      topicBuiltin: "Built-in",
      topicBuiltinHint: "Built-in topics cannot be deleted",
      topicNoDelete: "Locked",
      topicCustom: "Custom",
      topicKeyLabel: "Topic key (English)",
      topicKeyPh: "e.g. music",
      topicNameLabel: "Topic name",
      topicNamePh: "e.g. Music",
      topicAdd: "Add topic",
      topicAdded: "Topic added",
      topicDeleted: "Topic deleted",
      confirmDeleteTopic: "Delete topic \"{name}\"? Sites using it will be changed to \"Other\".",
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
      rename: "Rename",
      renamePrompt: "Enter the new username (1-32 characters):",
      renamed: "Username updated",
      renameFailed: "Failed to rename",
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
      topicLabel: "Category",
      filterTopic: "Filter by category",
      allTopics: "All categories",
      topic_game: "Game",
      topic_tool: "Tool",
      topic_blog: "Blog",
      topic_portfolio: "Portfolio",
      topic_education: "Education",
      topic_business: "Business",
      topic_other: "Other",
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
      // Collaboration
      invitesTitle: "Pending invitations",
      invitesDesc: "Other users invited you to collaborate on their sites.",
      noInvites: "No invitations",
      invitedBy: "Invited by",
      accept: "Accept",
      decline: "Decline",
      inviteAccepted: "Joined as collaborator",
      inviteDeclined: "Invitation declined",
      sitesDescCollab: "Sites you own or have been invited to collaborate on.",
      edit: "Edit",
      collaborators: "Collaborators",
      editSite: "Edit site",
      editSiteDesc: "Update site files, name and description. The URL stays the same.",
      replaceFile: "Replace files (optional, keeps current files if empty)",
      filesManager: "File Manager",
      tabBasic: "Basic info",
      tabFiles: "Files",
      filesManagerDesc: "View, edit, create or delete site files online. Changes apply instantly.",
      fileList: "Files",
      newFile: "+ New",
      newFilePrompt: "Enter new file path (e.g. new-page.html or css/style.css):",
      selectFileHint: "Select a file on the left to start editing",
      deleteFile: "Delete file",
      saveFile: "Save file",
      fileSaved: "File saved, site updated",
      fileCreated: "File created",
      fileDeleted: "File deleted, site updated",
      confirmDeleteFile: "Delete file \"{name}\"? This cannot be undone.",
      saving: "Saving…",
      noFiles: "This site has no files yet",
      binaryFileHint: "This file type can't be edited online. Replace it by uploading a ZIP.",
      operationFailed: "Operation failed",
      save: "Save changes",
      cancel: "Cancel",
      updated: "Site updated",
      owner: "Owner",
      collabList: "Collaborators",
      noCollabs: "No collaborators yet",
      inviteUser: "Invite user",
      inviteUserPh: "Enter username",
      sendInvite: "Send invite",
      inviteSent: "Invitation sent, waiting for acceptance",
      removeCollab: "Remove",
      confirmRemoveCollab: "Remove collaborator \"{name}\"?",
      invitedBadge: "Collaborating",
      updatedAt: "Updated",
      errInviteSelf: "You cannot invite yourself",
      noUsersToInvite: "No other users to invite",
      errUserNotFound: "User not found",
      navAdmin: "Admin",
      backDashboard: "Back to dashboard",
      adminEyebrow: "Administrator console",
      adminHero1: "Manage it all",
      adminHero2: "at a glance",
      adminHeroSub: "Manage every uploaded site and account here. Only administrators can access this page.",
      allSitesTitle: "All sites",
      allSitesDesc: "Every site uploaded by all users, editable or deletable by admins.",
      deleted: "Deleted",
      openSourceLink: "This site is open source · View source on GitHub",
    },
  };

  const LANGS = ["zh", "zh-TW", "en"];
  const LANG_LABELS = {
    zh: "简体中文",
    "zh-TW": "繁體中文",
    en: "English",
  };
  const GLOBE_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9"></circle>' +
    '<path d="M3 12h18M12 3c2.6 2.7 4 6.1 4 9s-1.4 6.3-4 9c-2.6-2.7-4-6.1-4-9s1.4-6.3 4-9z"></path>' +
    '</svg>';
  const STORAGE_KEY = "deployly_lang";
  let lang = localStorage.getItem(STORAGE_KEY) || "zh";
  if (!DICT[lang]) lang = "zh";

  function t(key, vars) {
    let value = (DICT[lang] || DICT.zh)[key];
    if (value === undefined) value = DICT.zh[key] !== undefined ? DICT.zh[key] : key;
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
    scope.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const label = t(el.dataset.i18nTitle);
      el.title = label;
      el.setAttribute("aria-label", label);
    });
    scope.querySelectorAll("[data-i18n-toggle]").forEach((el) => {
      el.title = t("langMenuTitle");
      el.setAttribute("aria-label", t("langMenuTitle"));
    });
    scope.querySelectorAll(".lang-menu-item").forEach((el) => {
      const active = el.dataset.lang === lang;
      el.classList.toggle("active", active);
      el.setAttribute("aria-selected", active ? "true" : "false");
      if (active) el.setAttribute("aria-checked", "true");
      else el.removeAttribute("aria-checked");
    });
    document.documentElement.lang =
      lang === "zh" ? "zh-CN" : lang === "zh-TW" ? "zh-TW" : "en";
  }

  function setLang(next) {
    lang = DICT[next] ? next : "zh";
    localStorage.setItem(STORAGE_KEY, lang);
    apply();
    document.dispatchEvent(new CustomEvent("deployly:langchange", { detail: lang }));
  }

  function getLang() {
    return lang;
  }

  function syncMenuSpacing() {
    // 菜单展开时把页面主体下移，避免浮层遮挡搜索框等交互元素。
    // 仅在菜单与主体内容水平重叠且垂直遮挡时计算偏移量。
    const openMenu = document.querySelector(".lang-menu:not([hidden])");
    const body = document.body;
    if (!openMenu) {
      body.classList.remove("lang-menu-open");
      body.style.removeProperty("--lang-shift");
      return;
    }
    const main = body.querySelector("main, .login-card, .admin-main");
    if (!main) return;
    const m = openMenu.getBoundingClientRect();
    const c = main.getBoundingClientRect();
    const horizontalOverlap = m.right > c.left && m.left < c.right;
    const shift = horizontalOverlap && m.bottom > c.top ? Math.ceil(m.bottom - c.top + 16) : 0;
    body.style.setProperty("--lang-shift", shift + "px");
    body.classList.toggle("lang-menu-open", shift > 0);
  }

  function closeMenus(except) {
    document.querySelectorAll(".lang-menu").forEach((menu) => {
      if (menu !== except) menu.hidden = true;
    });
    syncMenuSpacing();
  }

  function buildMenu(trigger) {
    if (trigger._langMenu) return;
    trigger.innerHTML = GLOBE_ICON;

    const wrap = document.createElement("div");
    wrap.className = "lang-switcher";

    const menu = document.createElement("div");
    menu.className = "lang-menu";
    menu.hidden = true;
    menu.setAttribute("role", "listbox");
    LANGS.forEach((code) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "lang-menu-item";
      item.dataset.lang = code;
      item.setAttribute("role", "option");
      item.textContent = LANG_LABELS[code];
      item.addEventListener("click", function (e) {
        e.stopPropagation();
        setLang(code);
        menu.hidden = true;
        syncMenuSpacing();
      });
      menu.appendChild(item);
    });

    trigger.addEventListener("click", function (e) {
      e.stopPropagation();
      const willOpen = menu.hidden;
      closeMenus(menu);
      menu.hidden = !willOpen;
      syncMenuSpacing();
    });

    trigger.parentNode.insertBefore(wrap, trigger);
    wrap.appendChild(trigger);
    wrap.appendChild(menu);
    trigger._langMenu = menu;
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-i18n-toggle]").forEach(buildMenu);
    apply();
    document.addEventListener("click", function () {
      closeMenus();
    });
    window.addEventListener("resize", syncMenuSpacing);
  });

  window.DeploylyI18n = { t, apply, setLang, getLang };
})();
