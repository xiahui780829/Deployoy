(function () {
  "use strict";

  let topics = null; // [{key, label, builtin, count}]
  const listeners = new Set();

  function t(key) {
    return window.DeploylyI18n && window.DeploylyI18n.t
      ? window.DeploylyI18n.t(key)
      : key;
  }

  async function load(force) {
    if (topics && !force) return topics;
    try {
      const res = await fetch("/api/topics");
      topics = res.ok ? await res.json() : [];
    } catch (_) {
      topics = [];
    }
    emit();
    return topics;
  }

  function emit() {
    listeners.forEach((fn) => {
      try { fn(topics || []); } catch (_) { /* ignore */ }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function invalidate() {
    topics = null;
  }

  function all() {
    return topics || [];
  }

  function find(key) {
    return all().find((x) => x.key === key) || null;
  }

  function label(key) {
    const item = find(key || "other");
    if (!item) return t("topic_" + (key || "other"));
    return item.builtin ? t("topic_" + item.key) : item.label;
  }

  function cssClass(key) {
    // 自定义主题没有专属配色，统一用 other 的样式，避免样式表缺失导致穿帮
    const item = find(key);
    return item && item.builtin ? key : "other";
  }

  function fillSelect(el, opts) {
    if (!el) return;
    opts = opts || {};
    const current = el.value;
    const includeBlank = !!opts.includeBlank;
    const blankText = opts.blankText || t("topicLabel");
    el.innerHTML = "";
    if (includeBlank) {
      const b = document.createElement("option");
      b.value = "";
      b.textContent = blankText;
      el.appendChild(b);
    }
    all().forEach((item) => {
      const o = document.createElement("option");
      o.value = item.key;
      o.textContent = label(item.key);
      el.appendChild(o);
    });
    if (current && all().some((x) => x.key === current)) el.value = current;
  }

  function fillChips(container, activeTopic, onSelect) {
    if (!container) return;
    container.innerHTML = "";
    const make = (key, text) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "topic-chip" + (key === activeTopic ? " active" : "");
      b.dataset.topic = key;
      b.textContent = text;
      b.setAttribute("data-topic-label", key);
      b.addEventListener("click", () => onSelect(key));
      return b;
    };
    container.appendChild(make("", t("allTopics")));
    all().forEach((item) => container.appendChild(make(item.key, label(item.key))));
  }

  window.DeploylyTopics = {
    load, subscribe, invalidate, all, find, label, cssClass, fillSelect, fillChips,
  };
})();
