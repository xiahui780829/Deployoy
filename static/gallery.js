const list = document.getElementById("list");
const empty = document.getElementById("empty");
const navLink = document.getElementById("navLink");

fetch("/api/me").then((res) => {
  navLink.textContent = res.ok ? "管理后台" : "登录";
  navLink.href = res.ok ? "/dashboard" : "/login";
});

async function load() {
  const res = await fetch("/api/public/sites");
  const sites = await res.json();

  list.innerHTML = "";
  empty.hidden = sites.length > 0;

  sites.forEach((site) => {
    const card = document.createElement("a");
    card.className = "card";
    card.href = `/sites/${encodeURIComponent(site.id)}/`;

    const title = document.createElement("h2");
    title.textContent = site.name;

    const desc = document.createElement("p");
    desc.textContent = site.description;

    const go = document.createElement("span");
    go.className = "go";
    go.textContent = "进入 →";

    card.append(title, desc, go);
    list.appendChild(card);
  });
}

load();
