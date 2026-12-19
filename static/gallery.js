const list = document.getElementById("list");
const empty = document.getElementById("empty");
const navLink = document.getElementById("navLink");
const searchInput = document.getElementById("searchInput");
const topicChips = document.getElementById("topicChips");
const { t, getLang } = window.DeploylyI18n;
const Topics = window.DeploylyTopics;

let sites = [];
let activeTopic = "";

fetch("/api/me").then((res) => {
  navLink.textContent = res.ok ? t("navDashboard") : t("navLogin");
  navLink.href = res.ok ? "/dashboard" : "/login";
});

function descriptionOf(site) {
  const match = site.description.match(/^由 (.+) 上传的网页项目 · (\d+) 个文件$/);
  if (match) {
    return t("autoDesc", {
      owner: match[1],
      count: `${match[2]} ${t(match[2] === "1" ? "file" : "files")}`,
    });
  }
  return site.description;
}

function topicLabel(topic) {
  return Topics.label(topic || "other");
}

function render() {
  list.innerHTML = "";
  const raw = (searchInput.value || "").trim();
  const byId = raw.startsWith("#");
  const keyword = raw.toLowerCase();
  const idQuery = raw.slice(1).toLowerCase();
  const filtered = sites.filter((s) => {
    if (activeTopic && (s.topic || "other") !== activeTopic) return false;
    if (!raw) return true;
    if (byId) return (s.id || "").toLowerCase().includes(idQuery);
    return (
      s.name.toLowerCase().includes(keyword) ||
      s.description.toLowerCase().includes(keyword) ||
      (s.owner || "").toLowerCase().includes(keyword)
    );
  });

  empty.hidden = filtered.length > 0;

  filtered.forEach((site) => {
    const card = document.createElement("a");
    card.className = "card" + (site.pinned ? " pinned" : "");
    card.href = `/sites/${encodeURIComponent(site.id)}/`;

    // 画面预览：有 index.html 的站点显示缩放缩略图
    if (site.has_index) {
      const thumb = document.createElement("div");
      thumb.className = "card-thumb";
      const frame = document.createElement("iframe");
      frame.src = `/sites/${encodeURIComponent(site.id)}/`;
      frame.loading = "lazy";
      frame.tabIndex = -1;
      frame.title = t("preview");
      thumb.appendChild(frame);
      card.appendChild(thumb);
    }

    if (site.pinned) {
      const badge = document.createElement("span");
      badge.className = "pin-badge";
      badge.textContent = "★ " + t("pinned");
      card.appendChild(badge);
    }

    const main = document.createElement("div");
    main.className = "card-main";
    const title = document.createElement("h2");
    title.textContent = site.name;
    const tag = document.createElement("span");
    tag.className = "topic-tag topic-" + Topics.cssClass(site.topic || "other");
    tag.textContent = topicLabel(site.topic);
    title.appendChild(tag);

    const desc = document.createElement("p");
    desc.textContent = descriptionOf(site);

    const idLine = document.createElement("span");
    idLine.className = "site-id";
    idLine.textContent = "#" + site.id;
    idLine.title = t("copyId");
    idLine.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(site.id);
        const original = idLine.textContent;
        idLine.textContent = t("copied");
        setTimeout(() => (idLine.textContent = original), 1200);
      } catch (_) {}
    });

    const go = document.createElement("span");
    go.className = "go";
    go.textContent = t("enter");

    main.append(title, desc, idLine, go);
    card.appendChild(main);
    list.appendChild(card);
  });
}

async function load() {
  const res = await fetch("/api/public/sites");
  sites = await res.json();
  render();
}

searchInput.addEventListener("input", render);

function renderChips() {
  Topics.fillChips(topicChips, activeTopic, (key) => {
    activeTopic = key;
    renderChips();
    render();
  });
}

Topics.subscribe(() => {
  // 若当前筛选的主题已被删除，回退到全部
  if (activeTopic && !Topics.find(activeTopic)) activeTopic = "";
  renderChips();
  render();
});

document.addEventListener("deployly:langchange", function () {
  fetch("/api/me").then((res) => {
    navLink.textContent = res.ok ? t("navDashboard") : t("navLogin");
  });
  searchInput.placeholder = t("searchPlaceholder");
  renderChips();
  render();
});

Topics.load();
load();
