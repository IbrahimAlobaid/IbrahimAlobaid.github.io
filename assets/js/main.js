// Timeprint is hosted independently; only the explicit homepage hash mounts it.
(() => {
  const url = "https://timeprint-life-weeks.perkydrape16.chatgpt.site/";
  let view = null;
  let previous = null;
  function syncTimeprint() {
    const active = (location.pathname === "/" || location.pathname === "/ar/") && location.hash === "#timeprint";
    if (!active) {
      if (!view) return;
      view.remove();
      view = null;
      for (const [node, wasInert] of previous.nodes) node.inert = wasInert;
      document.body.style.overflow = previous.overflow;
      document.title = previous.title;
      previous = null;
      return;
    }
    if (view) return;
    const arabic = document.documentElement.lang === "ar";
    previous = { title: document.title, overflow: document.body.style.overflow,
      nodes: Array.from(document.body.children, node => [node, node.inert]) };
    view = document.createElement("section");
    view.setAttribute("aria-label", "Timeprint");
    view.id = "timeprint-view";
    view.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;background:#FAFBF9;color:#172028";
    const bar = document.createElement("div");
    bar.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 16px;flex-wrap:wrap;border-bottom:1px solid #d8dfdb;background:#FAFBF9;font:600 14px/1.5 system-ui,sans-serif";
    const home = document.createElement("a");
    home.href = "#top";
    home.textContent = arabic ? "العودة إلى موقع إبراهيم" : "Back to Ibrahim's website";
    home.style.cssText = "color:#172028;text-decoration:underline";
    const direct = document.createElement("a");
    direct.href = url;
    direct.target = "_blank";
    direct.rel = "noopener noreferrer";
    direct.textContent = arabic ? "فتح Timeprint مباشرة" : "Open Timeprint directly";
    direct.style.cssText = "color:#172028;text-decoration:underline";
    bar.append(home, direct);
    const iframe = document.createElement("iframe");
    iframe.title = "Timeprint | أثر الزمن";
    iframe.src = url;
    iframe.referrerPolicy = "no-referrer";
    iframe.setAttribute("sandbox","allow-scripts allow-same-origin allow-forms allow-downloads allow-popups");
    iframe.style.cssText = "width:100%;flex:1;min-height:0;border:0;display:block";
    view.append(bar, iframe);
    for (const [node] of previous.nodes) node.inert = true;
    document.body.style.overflow = "hidden";
    document.body.append(view);
    document.title = "Timeprint | أثر الزمن — Ibrahim Alobaid";
    home.focus({preventScroll:true});
  }
  window.addEventListener("hashchange", syncTimeprint);
  syncTimeprint();
})();

(() => {
  const nav = document.getElementById("nav");
  const button = document.getElementById("menu-btn");
  const links = [...nav.querySelectorAll(".nav__links a")];
  const sections = [...document.querySelectorAll("main > section[id]")];

  if (new URLSearchParams(location.search).get("lang") === "ar" && location.pathname === "/") {
    location.replace("/ar/" + location.hash);
    return;
  }

  function menu(open) {
    document.body.classList.toggle("menu-open", open);
    button.setAttribute("aria-expanded", String(open));
  }
  button.addEventListener("click", () => {
    const open = !document.body.classList.contains("menu-open");
    menu(open);
    if (open) links[0].focus();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && document.body.classList.contains("menu-open")) {
      menu(false);
      button.focus();
    }
  });
  document.addEventListener("click", e => {
    if (!nav.contains(e.target) || e.target.closest("a")) menu(false);
  });
  nav.addEventListener("focusout", e => {
    if (e.relatedTarget && !nav.contains(e.relatedTarget)) menu(false);
  });
  matchMedia("(max-width:970px)").addEventListener("change", () => menu(false));

  if (sections.length && !document.body.classList.contains("page-articles")) {
    const lang = nav.querySelector(".lang-toggle");
    lang.hash = location.hash;
    window.addEventListener("hashchange", () => { lang.hash = location.hash; });
    const aliases = { writing: "/articles/", credentials: "#experience", talks: "#community" };
    function updateNav() {
      const current = sections.findLast(s => s.getBoundingClientRect().top <= innerHeight * .32);
      if (!current) return;
      const target = aliases[current.id] || "#" + current.id;
      links.forEach(a => {
        const active = a.getAttribute("href").endsWith(target);
        a.classList.toggle("is-active", active);
        if (active) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    }
    updateNav();
    window.addEventListener("scroll", updateNav, { passive: true });
  }

  const portrait = document.querySelector(".portrait");
  if (portrait) {
    const motion = matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)");
    portrait.addEventListener("pointermove", event => {
      if (!motion.matches) return;
      const bounds = portrait.getBoundingClientRect();
      const angle = -28 + 16 * ((event.clientY - bounds.top) / bounds.height - .5);
      portrait.style.setProperty("--angle", angle + "deg");
    });
    portrait.addEventListener("pointerleave", () => portrait.style.removeProperty("--angle"));
  }

  const projects = document.getElementById("projects");
  if (projects) {
    const [prev, next] = document.querySelectorAll("[data-step]");
    function updateControls() {
      const offset = Math.abs(projects.scrollLeft);
      prev.disabled = offset < 2;
      next.disabled = offset + projects.clientWidth >= projects.scrollWidth - 2;
    }
    for (const control of [prev, next]) {
      control.addEventListener("click", () => {
        const step = projects.children[1].offsetLeft - projects.children[0].offsetLeft;
        projects.scrollBy({ left: Number(control.dataset.step) * step });
      });
    }
    projects.addEventListener("scroll", updateControls, { passive: true });
    new ResizeObserver(updateControls).observe(projects);
    updateControls();
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
