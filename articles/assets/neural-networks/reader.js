(() => {
  const plate = document.querySelector(".nn-plate");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const links = document.querySelectorAll(".lang-toggle, .post-meta__lang");
  const alternate = links[0].getAttribute("href");
  function preserveSection() {
    links.forEach(link => link.setAttribute("href", alternate + location.hash));
  }
  preserveSection();
  window.addEventListener("hashchange", preserveSection);

  // Links shared from the original single-page guide now open the full article.
  const oldChapter = document.getElementById(location.hash.slice(1));
  if (plate && oldChapter?.matches("a.nn-card")) {
    location.replace(oldChapter.href);
    return;
  }

  if (plate?.querySelector(".nn-schematic")) {
    const trace = plate.querySelector(".nn-schematic");
    const caption = plate.querySelector("[aria-live]");
    function showPass(direction) {
      plate.querySelectorAll("[data-flow]").forEach(button => {
        button.setAttribute("aria-pressed", String(button.dataset.flow === direction));
      });
      caption.textContent = caption.dataset[direction];
      trace.getAnimations({subtree: true}).forEach(animation => animation.cancel());
      if (reducedMotion.matches) return;
      trace.querySelectorAll(".nn-signal").forEach((path, index) => {
        const forward = direction === "forward";
        const start = forward ? 6 : -99;
        const end = forward ? -99 : 6;
        path.animate([
          {strokeDashoffset: start, opacity: 0},
          {strokeDashoffset: start, opacity: 1, offset: .08},
          {strokeDashoffset: end, opacity: 1, offset: .92},
          {strokeDashoffset: end, opacity: 0}
        ], {duration: 860, delay: (forward ? index : 2 - index) * 670, easing: "ease-in-out"});
      });
    }
    plate.querySelectorAll("[data-flow]").forEach(button => {
      button.addEventListener("click", () => showPass(button.dataset.flow));
    });
    showPass("forward");
  }

  if (!reducedMotion.matches && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(({target}) => {
        target.classList.add("nn-enter");
        observer.unobserve(target);
      });
    }, {threshold: .08});
    document.querySelectorAll(".nn-chapter > h2, .nn-lab, .nn-player, .nn-card").forEach(item => observer.observe(item));
  }
})();

document.querySelectorAll("[data-player]").forEach(player => {
  const slides = [...player.querySelectorAll(".nn-frame")];
  const controls = player.querySelector(".nn-player__controls");
  const previous = controls.querySelector('[data-step="-1"]');
  const next = controls.querySelector('[data-step="1"]');
  const play = controls.querySelector("[data-play]");
  const originalLabel = play.textContent;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let position = 0;
  let timer;
  function stop() {
    clearInterval(timer);
    timer = undefined;
    play.textContent = originalLabel;
    play.setAttribute("aria-pressed", "false");
  }
  function show(index) {
    const oldFrame = slides[position];
    slides[position].hidden = true;
    position = index;
    slides[position].hidden = false;
    if (!reduced.matches && oldFrame !== slides[index]) {
      const oldDots = oldFrame.querySelectorAll("circle");
      slides[index].querySelectorAll("circle").forEach((dot, i) => {
        if (!oldDots[i]) return;
        const dx = oldDots[i].cx.baseVal.value - dot.cx.baseVal.value;
        const dy = oldDots[i].cy.baseVal.value - dot.cy.baseVal.value;
        dot.animate([{transform: "translate(" + dx + "px," + dy + "px)"}, {transform: "none"}],
                    {duration: 320, easing: "ease-out"});
      });
      const oldLines = oldFrame.querySelectorAll("path");
      const newLines = slides[index].querySelectorAll("path");
      if (oldLines.length === newLines.length) {
        newLines.forEach((line, i) => {
          const from = oldLines[i].getAttribute("d"), to = line.getAttribute("d");
          if (from !== to) line.animate([{d: 'path("' + from + '")'}, {d: 'path("' + to + '")'}],
                                        {duration: 320, easing: "ease-out"});
        });
      }
    }
    previous.disabled = position === 0;
    next.disabled = position === slides.length - 1;
    controls.querySelector("output").textContent = (position + 1) + " / " + slides.length;
    if (next.disabled) stop();
  }
  previous.addEventListener("click", () => { stop(); show(position - 1); });
  next.addEventListener("click", () => { stop(); show(position + 1); });
  play.addEventListener("click", () => {
    if (timer !== undefined) { stop(); return; }
    if (next.disabled) show(0);
    play.textContent = play.dataset.stop;
    play.setAttribute("aria-pressed", "true");
    timer = setInterval(() => show(position + 1), 1500);
  });
  function motionPreference() {
    stop();
    play.hidden = reduced.matches;
  }
  reduced.addEventListener("change", motionPreference);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  controls.hidden = false;
  motionPreference();
  show(0);
});

const topicIndex = document.querySelector(".nn-index");
if (topicIndex) {
  const searchBox = topicIndex.querySelector(".nn-search");
  const field = searchBox.querySelector("input");
  const output = searchBox.querySelector("output");
  const groups = [...topicIndex.querySelectorAll("details")];
  const normal = text => text.toLowerCase().normalize("NFKD").replace(/\p{M}|ـ/gu, "").trim();
  const initial = new Map();
  searchBox.hidden = false;
  field.addEventListener("input", () => {
    const query = normal(field.value);
    let matches = 0;
    for (const group of groups) {
      if (query && !initial.has(group)) initial.set(group, group.open);
      const chapterMatches = normal(group.querySelector("summary").textContent).includes(query);
      let shown = 0;
      for (const item of group.querySelectorAll("li")) {
        item.hidden = !(chapterMatches || normal(item.textContent).includes(query));
        if (!item.hidden) shown++;
      }
      group.hidden = shown === 0;
      if (query) group.open = !group.hidden;
      else if (initial.has(group)) group.open = initial.get(group);
      matches += shown;
    }
    if (!query) initial.clear();
    const lang = document.documentElement.lang;
    output.textContent = !query ? "" : lang === "ar"
      ? "الموضوعات المطابقة: " + matches.toLocaleString("ar")
      : "Matching topics: " + matches;
  });
}

const lessonTracks = document.querySelectorAll(".nn-listen audio");
for (const track of lessonTracks) {
  track.addEventListener("play", () => {
    for (const other of lessonTracks) if (other !== track) other.pause();
  });
  const disclosure = track.closest("details");
  disclosure?.addEventListener("toggle", () => { if (!disclosure.open) track.pause(); });
}
