# Ibrahim Alobaid — Personal Site

Live at **https://ibrahim-dev.me** (English) and **https://ibrahim-dev.me/ar/** (Arabic).

Static bilingual portfolio using **IA 01**. Original signature paths and project illustrations live in `assets/ia/`. The local IBM Plex Sans and IBM Plex Sans Arabic web fonts and OFL licenses live in `assets/fonts/`. See DESIGN.md for usage.

## Structure

```
src/index.html        ← the page (English source of truth) — EDIT THIS
src/ar.json           ← Arabic strings, keyed by data-i18n attributes
tools/build.py        ← generates index.html, ar/index.html, sitemap.xml
index.html, ar/       ← generated — do not edit by hand
assets/               ← css, js, images (portrait, OG image, icons)
robots.txt, sitemap.xml, site.webmanifest, llms.txt, 404.html, favicon.ico
```

## Edit → build → publish

```bash
python tools/build.py
git add -A && git commit -m "Update site" && git push
```

- **English text:** edit `src/index.html`.
- **Arabic text:** edit the matching key in `src/ar.json`. The build stops and lists any key that's missing.
- **New Q&A item:** copy a `<details class="faq__item">` block in `src/index.html`, give it new `faq.qN` / `faq.aN` keys, and add both to `src/ar.json`. The FAQPage structured data is generated from the visible Q&A automatically.

## Articles

Lesson 04 on KV caching uses `src/articles/kv-cache/{ar,en}.html` and `articles/assets/kv-cache/`.
Run `python3 articles/assets/kv-cache/cache.py` to test cached attention against full recomputation.

Lesson 03 on information flow graphs uses `src/articles/information-flow/{ar,en}.html`
and `articles/assets/information-flow/`. Run `python3 articles/assets/information-flow/flow.py`
to check the worked path and edge counts. Both editions link back to lesson 02.

Lesson 02 on rotary position embedding uses `src/articles/rope/{ar,en}.html` and
`articles/assets/rope/`. It shares the first lesson’s base stylesheet. Both lessons
are registered in `tools/articles.py` and link to each other in each language.

The bilingual interactive self-attention lesson lives in `src/articles/self-attention/{ar,en}.html`.
Its styles, interactive components and cover are under `articles/assets/self-attention/`.
Run `python tools/build.py` to publish both editions at `/ar/articles/self-attention/` and
`/articles/self-attention/` and refresh the article directories, feeds and sitemap.

Source Markdown lives in `Voice-Agent-Series/` (Obsidian format: callouts, `[[wikilinks]]`, `![[images]]`,
Mermaid, `$$math$$`, footnotes). The build turns it into:

- `/articles/` and `/ar/articles/` — directory of the three series
- `/articles/voice-ai-engineering/` and `/ar/articles/voice-ai-engineering/` — Voice AI series hub and 16-part roadmap
- `/articles/<slug>/` and `/ar/articles/<slug>/` — article pages with TOC, reading progress, copyable code,
  pre-rendered SVG diagrams (no client-side Mermaid), MathML formulas, lab downloads, Q&A, author box, prev/next
- `/articles/feed.xml`, `/ar/articles/feed.xml` — RSS

**Add the next article (e.g. 06):**
1. Put `06-…-EN.md`, `06-…-AR.md` and its images in `Voice-Agent-Series/`.
2. Add an entry to `src/articles/series.json` → `articles` (slug, files, keywords, lab files).
3. Add 5–6 Q&A pairs per language to `src/articles/faqs.json` under the same slug.
4. `python tools/build.py`, then commit and push.

The eight-part neural networks series is in `src/articles/neural-networks/{ar,en}/`.
Each numbered Markdown file builds one article in that edition under `/articles/neural-networks/<topic>/`
or its Arabic counterpart. The series index links all eight articles. Write inline LaTeX between `\(` and `\)` and display
LaTeX between `\[` and `\]`. Install `latex2mathml==3.81.1` alongside the existing build
dependencies. The build typesets the math and highlights Python before serving the page.

The illustrated examples in the neural network manuscripts use local WebP images in `articles/assets/neural-networks/illustrations/`.

The second lesson uses the same eight-part layout in `src/articles/character-bigram/{ar,en}/`.
Its data, Python module and interactive exercises live in `articles/code/character-bigram/`
and `articles/assets/character-bigram/`. The hub includes the corpus attribution and glossary.

The third lesson lives in `src/articles/character-context/{ar,en}/`. Its eight labs read the fixed-window MLP checkpoints in `articles/assets/character-context/`. The downloadable `articles/code/character-context/context-lab.zip` contains the character models, corpus and equal-budget comparison script. Run the scripts from the extracted folder with Python 3.10+ and PyTorch.

The fourth lesson is in `src/articles/batch-normalization/{ar,en}/`. Run `python norm_lab.py` from the extracted lab bundle to reproduce the diagnostics, or `python compare_scales.py` to compare hidden and output scales across three seeds.

The fifth lesson lives in `src/articles/manual-backpropagation/{ar,en}/`. Extract `articles/code/manual-backpropagation/backward-lab.zip` and run `python audit_gradients.py` to compare the manual derivatives with autograd and directional finite differences. Run `python backward_lab.py --names names.txt` to reproduce the held-out names experiment.

Diagrams render once with headless Chrome (Playwright) and are cached in `tools/cache/render-cache.json`.
Very wide left-to-right flowcharts are automatically re-oriented top-to-bottom so they stay readable.

## SEO in place

- Separate, crawlable English and Arabic URLs with `hreflang` and canonical tags
- JSON-LD: `WebSite`, `ProfilePage`, `Person` (with Arabic and alternate spellings of the name), `Organization` (Syrian AI Community), `FAQPage`
- Open Graph / Twitter card with a 1200×630 share image
- `sitemap.xml` (with hreflang alternates and image), `robots.txt`, favicons, web manifest, `llms.txt` for AI search engines
- IndexNow key file at the root for instant Bing/Yandex submission

## Run locally

```bash
python -m http.server 5173 --bind 127.0.0.1
```
