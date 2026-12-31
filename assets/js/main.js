(() => {
  const nav = document.getElementById("nav");
  const button = document.getElementById("menu-btn");
  const links = [...nav.querySelectorAll(".nav__links a")];
  const sections = [...document.querySelectorAll("main > section[id]")];

  if (new URLSearchParams(location.search).get("lang") === "ar" && location.pathname === "/") {
    location.replace("/ar/" + location.hash);
    return;
  }

  // Serve Timeprint from ChatGPT Sites without leaving the portfolio URL.
  if (location.pathname === "/" || location.pathname === "/ar/") {
    const originalTitle = document.title;
    const routeStyle = document.createElement("style");
    routeStyle.textContent = `
      html, body { overflow: hidden !important; }
      body > :not(#timeprint-app) { display: none !important; }
      #timeprint-app {
        display: block; position: fixed; inset: 0; z-index: 10000;
        width: 100%; height: 100%; max-width: none; border: 0;
        background: #FAFBF9; color-scheme: normal;
      }
    `;
    let frame;
    function showTimeprint() {
      if (location.hash.toLowerCase() === "#timeprint") {
        if (frame) return;
        frame = document.createElement("iframe");
        frame.id = "timeprint-app";
        frame.title = "أثر الزمن | Timeprint";
        frame.allow = "web-share";
        frame.src = "https://timeprint-ia.perkydrape16.chatgpt.site/";
        document.title = frame.title;
        document.head.append(routeStyle);
        document.body.append(frame);
        frame.focus({ preventScroll: true });
      } else if (frame) {
        frame.remove();
        frame = null;
        routeStyle.remove();
        document.title = originalTitle;
        document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:"instant"});
      }
    }
    window.addEventListener("hashchange", showTimeprint);
    showTimeprint();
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
