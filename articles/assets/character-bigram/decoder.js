(() => {
  const figure = document.querySelector("#decoder");
  if (!figure) return;
  const ar = document.documentElement.lang === "ar";
  const t = (arabic, english) => ar ? arabic : english;
  const select = figure.querySelector("[data-length]");
  const back = figure.querySelector("[data-back]");
  const advance = figure.querySelector("[data-advance]");
  const drawing = figure.querySelector("[data-drawing]");
  const verdict = figure.querySelector("[data-verdict]");
  const model = {
    ".": {a: 0.6, b: 0.4},
    a: {a: 0.4, b: 0.2, ".": 0.4},
    b: {a: 0.05, b: 0.05, ".": 0.9}
  };
  const format = value => Number(value.toPrecision(5)).toString();
  const isolate = value => "\u2066" + value + "\u2069";
  let step = 1;

  function transitions(previous, letters) {
    const winners = {};
    for (const letter of letters) {
      for (const [from, prefix] of Object.entries(previous)) {
        const probability = prefix.probability * model[from][letter];
        if (!winners[letter] || probability > winners[letter].probability) {
          winners[letter] = {from, probability, path: prefix.path + letter};
        }
      }
    }
    return winners;
  }

  function nodes(column, x) {
    return Object.entries(column).map(([key, state], index) => ({
      key, ...state, x, y: Object.keys(column).length === 1 ? 88 : 48 + 86 * index
    }));
  }

  function render() {
    const length = Number(select.value);
    let column = {".": {probability: 1, path: ""}};
    let previous;
    for (let k = 1; k <= step; k++) {
      previous = column;
      column = transitions(previous, k > length ? ["."] : ["a", "b"]);
    }
    const left = nodes(previous, 90), right = nodes(column, 390);
    const edges = [];
    for (const to of right) {
      for (const from of left) {
        const win = from.key === to.from;
        const attrs = win ? 'class="dp-edge dp-win"' : 'class="dp-edge"';
        const path = Art.line(from.x + 52, from.y, to.x - 52, to.y, attrs);
        edges.push({win, path});
      }
    }
    let diagram = edges.sort((a, b) => Number(a.win) - Number(b.win)).map(e => e.path).join("");
    for (const node of [...left, ...right]) {
      diagram += '<rect x="' + (node.x - 52) + '" y="' + (node.y - 28) +
        '" width="104" height="56" rx="6" class="dp-node"/>';
      diagram += Art.label(node.x, node.y - 3, node.path || ".", 'class="dp-prefix"');
      diagram += Art.label(node.x, node.y + 18, format(node.probability), 'class="dp-score"');
    }
    drawing.innerHTML = Art.svg(480, 180, diagram);
    const summaries = Object.values(column).map(s => isolate(s.path + " = " + format(s.probability)));
    verdict.textContent = step > length
      ? t("بعد احتساب النهاية يفوز ", "Including the end, the winner is ") + summaries[0]
      : t("الموضع ", "Position ") + step + t("، أفضل البوادئ لكل نهاية: ", ", best prefixes for each ending: ") + summaries.join(" · ");
    back.disabled = step === 1;
    advance.disabled = step === length + 1;
  }

  select.addEventListener("change", () => { step = 1; render(); });
  back.addEventListener("click", () => { step--; render(); });
  advance.addEventListener("click", () => { step++; render(); });
  figure.querySelector("[data-decoder-controls]").hidden = false;
  render();
})();
