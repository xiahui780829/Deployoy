const list = document.getElementById("list");
const empty = document.getElementById("empty");
const navLink = document.getElementById("navLink");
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
  empty.hidden = sites.length > 0;

  sites.forEach((site) => {
    const card = document.createElement("a");
    card.className = "card";
    card.href = `/sites/${encodeURIComponent(site.id)}/`;

    const title = document.createElement("h2");
    title.textContent = site.name;

    const desc = document.createElement("p");
    desc.textContent = descriptionOf(site);

    const go = document.createElement("span");
    go.className = "go";
    go.textContent = t("enter");

    card.append(title, desc, go);
    list.appendChild(card);
  });
}

async function load() {
  const res = await fetch("/api/public/sites");
  sites = await res.json();
  render();
}

document.addEventListener("deployly:langchange", function () {
  fetch("/api/me").then((res) => {
    navLink.textContent = res.ok ? t("navDashboard") : t("navLogin");
  });
  render();
});

load();
