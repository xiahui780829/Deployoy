const list = document.getElementById("list");
const empty = document.getElementById("empty");
const navLink = document.getElementById("navLink");
const searchInput = document.getElementById("searchInput");
const { t, getLang } = window.DeploylyI18n;

let sites = [];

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

function render() {
  list.innerHTML = "";
  const keyword = (searchInput.value || "").trim().toLowerCase();
  const filtered = keyword
    ? sites.filter(
        (s) =>
          s.name.toLowerCase().includes(keyword) ||
          s.description.toLowerCase().includes(keyword) ||
          (s.owner || "").toLowerCase().includes(keyword)
      )
    : sites;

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

    const desc = document.createElement("p");
    desc.textContent = descriptionOf(site);

    const go = document.createElement("span");
    go.className = "go";
    go.textContent = t("enter");

    main.append(title, desc, go);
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

document.addEventListener("deployly:langchange", function () {
  fetch("/api/me").then((res) => {
    navLink.textContent = res.ok ? t("navDashboard") : t("navLogin");
  });
  searchInput.placeholder = t("searchPlaceholder");
  render();
});

load();
