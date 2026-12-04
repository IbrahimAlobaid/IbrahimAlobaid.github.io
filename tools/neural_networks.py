"""Render the bilingual neural networks series using the site's reading layout."""
from functools import lru_cache
from html import unescape
import re

import character_bigram as bigram
import character_context as context
import batch_normalization as norm
import manual_backpropagation as backward

from neural_examples import example_frames
from neural_figures import frames, player, svg

from latex2mathml.converter import convert

from articles import Article, PERSON, ROOT, SITE, UI, breadcrumb_ld, esc, fmt_date, footer, head, make_md, nav, series_card, text_of

SLUG = "neural-networks"
ASSETS = "/articles/assets/neural-networks"
PYTHON_LAB = "/articles/code/neural-networks/neural_lab.py"
DATE = "2026-12-03"
ILLUSTRATED = {context.SLUG: context, norm.SLUG: norm, backward.SLUG: backward}
SERIES_ORDER = (SLUG, bigram.SLUG, context.SLUG, norm.SLUG, backward.SLUG)
COVER = ASSETS + "/network.jpg"
TEXT = {
    "ar": {
        "title": "كيف تتعلّم الشبكات العصبونية؟", "opening": "كيف تتعلّم", "subject": "الشبكات العصبونية؟",
        "topic": "التعلّم العميق", "format": "سلسلة من ثمانية أجزاء", "author": "إبراهيم العبيد",
        "dek": "غيّر وزنًا واحدًا. كيف تعرف إن كان تنبّؤ الشبكة سيتحسّن؟ تتبّع أثره من ميل منحنى إلى تدرّج الخسارة، ثم درّب شبكة من ٤١ معاملًا بيدك.",
        "card": "من ميل طريق جبلي إلى شبكة تتعلّم بأربعة أمثلة. في كل جزء شرح مصوّر وتجارب ببايثون.",
        "read": "ابدأ بالجزء الأول", "download": "حمّل ملف بايثون", "sections": "الأقسام الثمانية",
        "scope": "٨ مقالات مصوّرة · ٢٤ تجربة تفاعلية",
        "diagram": "مسار الإشارة في الشبكة", "forward": "التمرير الأمامي", "backward": "الانتشار العكسي",
        "forward_note": "تصل قيم المدخلات عبر طبقتين مخفيتين إلى التنبّؤ.", "backward_note": "يعود أثر الخسارة من الخرج لحساب حساسية كل وزن.",
        "section": "القسم", "experiment": "تجربة تفاعلية", "nojs": "يمكنك تنفيذ هذه التجربة باستخدام ملف بايثون المرافق.",
    },
    "en": {
        "title": "How do neural networks learn?", "opening": "How do", "subject": "neural networks learn?",
        "topic": "Deep learning", "format": "Eight-part series", "author": "Ibrahim Alobaid",
        "dek": "Change a single weight. How can you tell whether the prediction will improve? Follow its effect from the slope of a curve to the gradient of a loss, then train all 41 parameters yourself.",
        "card": "From the slope of a hillside to a network that learns from four examples. Each chapter includes an illustrated walkthrough and runnable Python examples.",
        "read": "Start with part one", "download": "Download the Python lab", "sections": "The eight sections",
        "scope": "8 illustrated articles · 24 interactive experiments",
        "diagram": "Signal path through the network", "forward": "Forward pass", "backward": "Backward pass",
        "forward_note": "Inputs travel through two hidden layers to produce a prediction.", "backward_note": "The loss gradient travels back from the output to each weight.",
        "section": "Section", "experiment": "Interactive experiment", "nojs": "Explore the same calculation in the companion Python file.",
    },
}

SYMBOLS = {
    slug: {name: rf"\frac{{\partial {output}}}{{\partial {name}}}" for name in inputs}
    for slug, output, inputs in [("graph", "d", ("a", "b", "c")), ("neuron", "o", ("b", "w_1", "w_2", "x_1", "x_2"))]
}
SYMBOLS["autograd"] = {"shared": "y=x^2+x"}
MARKUP = re.compile(r"```.*?```|`[^`\n]*`|\\\[(?P<block>.+?)\\\]|\\\((?P<inline>.+?)\\\)", re.S)
MD = make_md()
MD.options["html"] = True  # Manuscripts include native details/summary elements.


@lru_cache(maxsize=None)
def equation(tex, block=False):
    parts = re.split(r"\\allowbreak\s*|(?<=,)\\qquad\s*", tex) if block else [tex]
    items = []
    for part in parts:
        part = part.strip()
        opening, tree = convert(part, display="block" if block else "inline").split(">", 1)
        items.append(f'{opening} dir="ltr"><semantics>{tree.removesuffix("</math>")}'
                     f'<annotation encoding="application/x-tex">{esc(part)}</annotation></semantics></math>')
    tag, cls = ("div", "nn-equation") if block else ("span", "nn-inline")
    return f'<{tag} class="{cls}" dir="ltr">{"".join(items)}</{tag}>'


def series_text(lang, series):
    module = {bigram.SLUG: bigram, **ILLUSTRATED}.get(series)
    return TEXT[lang] | (module.TEXT[lang] if module else {})


def illustrations(series, slug, lang):
    module = {bigram.SLUG: bigram, **ILLUSTRATED}.get(series)
    return (module.frames if module else frames)(slug, lang)


def scene_image(key, alt="", thumbnail=False, assets=ASSETS):
    base = f"{assets}/illustrations/{key}"
    sizes = "(max-width: 740px) 90vw, 340px" if thumbnail else "(max-width: 780px) 92vw, 740px"
    return (f'<img src="{base}-600.webp" srcset="{base}-600.webp 600w, {base}-1200.webp 1200w" '
            f'sizes="{sizes}" width="1200" height="800" loading="lazy" decoding="async" alt="{esc(alt)}">')


def render_section(slug, body, lang, series):
    copy = series_text(lang, series)
    formulas = {}

    def protect(match):
        tex = match["block"] or match["inline"]
        if tex is None:
            return match[0]
        key = f"NNFORMULA{len(formulas)}TOKEN"
        formulas[key] = equation(tex, match["block"] is not None)
        return key

    markup = MD.render(MARKUP.sub(protect, body))
    for key, formula in formulas.items():
        if formula.startswith("<div"):
            markup = markup.replace(f"<p>{key}</p>", key)
        markup = markup.replace(key, formula)
    symbols = "".join(f'<span data-symbol="{key}">{equation(value)}</span>' for key, value in SYMBOLS.get(slug, {}).items())
    lab = f'id="lab" data-bigram="{slug}"' if series == bigram.SLUG else f'data-lab="{slug}"'
    if series in ILLUSTRATED:
        attr = {context.SLUG: "context", norm.SLUG: "norm", backward.SLUG: "backward"}[series]
        lab = f'id="lab" data-{attr}="{slug}"'
    def experiment(match):
        return (f'<figure class="nn-lab" id="experiment"><figcaption><span class="caps gold">{copy["experiment"]}</span>'
                f'<strong>{match[1]}</strong></figcaption><div {lab}><template>{symbols}</template>'
                f'<noscript>{copy["nojs"]}</noscript></div></figure>')
    markup = re.sub(r"<p>@lab (.+?)</p>", experiment, markup)
    if series == bigram.SLUG and slug == "sample":
        markup = markup.replace("<p>@decoder</p>", bigram.decoder_figure(lang))
    if series != bigram.SLUG:
        def figure(match):
            alt, caption = (unescape(value) for value in match.groups())
            return f'<figure class="nn-scene">{scene_image(slug, alt, assets=ILLUSTRATED[series].ASSETS if series in ILLUSTRATED else ASSETS)}<figcaption>{esc(caption)}</figcaption></figure>'
        markup = re.sub(r"<p>@photo (.+?) \| (.+?)</p>", figure, markup)
    if series == SLUG:
        markup = markup.replace("<p>@example-motion</p>", player(example_frames(slug, lang), lang))
    return markup.replace("<p>@motion</p>", player(illustrations(series, slug, lang), lang))


def article(lang, series=SLUG):
    c = series_text(lang, series)
    module = ILLUSTRATED.get(series)
    cover = module.COVER if module else bigram.COVER if series == bigram.SLUG else COVER
    return Article({"category": c["topic"]}, lang, series, 0, c["title"], c["dek"], c["topic"], module.DATE if module else DATE, cover)


def teaser(art, heading="h3"):
    c = series_text(art.lang, art.slug)
    image = bigram.ASSETS + "/pairs.svg" if art.slug == bigram.SLUG else ASSETS + "/network.svg"
    if art.slug in ILLUSTRATED:
        image = art.cover
    cover = f'<img src="{image}" width="640" height="336" alt="" loading="lazy">'
    return series_card(art.lang, art.path, art.title, f'{c["topic"]} · {c["format"]}', c["card"], cover, heading)


def number(n, lang):
    return str(n).translate(str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")) if lang == "ar" else str(n)


def load_parts(lang, series=SLUG):
    c = series_text(lang, series)
    hub = article(lang, series)
    folder = ROOT / "src" / "articles" / series / lang
    parts = []
    for path in sorted(folder.glob("*.md")):
        position, key = path.stem.split("-", 1)
        title, dek, content = path.read_text(encoding="utf-8").strip().split("\n\n", 2)
        title = title.removeprefix("# ")
        art = Article({"category": c["title"], "key": key}, lang, f"{series}/{key}",
                      int(position), title, dek, c["topic"], hub.date, hub.cover)
        art.body_html = render_section(key, content, lang, series)
        step = 0
        def heading(match):
            nonlocal step
            anchor, title = match.groups()
            if anchor != "worked-example":
                step += 1
                anchor = f"step-{step}"
            art.toc.append((anchor, text_of(title)))
            return f'<h2 id="{anchor}">{title}</h2>'
        art.body_html = re.sub(r'<h2 id="([^"]+)">(.*?)</h2>', heading, art.body_html)
        prose = re.sub(r"\x60{3}.*?\x60{3}|\\\[.*?\\\]|\]\(https?[^\s)]+\)", " ", content, flags=re.S)
        art.minutes = max(1, round(len(prose.split()) / (180 if lang == "ar" else 220)))
        parts.append(art)
    if [p.n for p in parts] != list(range(1, 9)):
        raise ValueError(f"Expected eight numbered {lang} manuscripts in {series}")
    return parts


def series_schema(hub):
    return {"@type": "CreativeWorkSeries", "@id": hub.url + "#series", "url": hub.url,
            "name": hub.title, "author": PERSON, "inLanguage": hub.lang}


def opening(art, other, crumbs, structured, scripts):
    series = art.slug.split("/")[0]
    c = series_text(art.lang, series)
    sheet = bigram.ASSETS if series == bigram.SLUG else ASSETS
    files = [f"{ASSETS}/{name}" for name in scripts]
    if series == bigram.SLUG:
        files = [ASSETS + "/art", bigram.ASSETS + "/bigram-data", bigram.ASSETS + "/bigram", ASSETS + "/reader"]
    if series == context.SLUG:
        sheet = context.ASSETS
        files = [ASSETS + "/art", sheet + "/context-model"]
        if art.meta.get("key") in ("embedding", "updates", "validation", "generate"):
            files.append(sheet + "/context-weights")
        files.extend([sheet + "/context", ASSETS + "/reader"])
    if series == norm.SLUG:
        sheet = norm.ASSETS
        files = [ASSETS + "/art"]
        if art.meta.get("key") == "diagnose":
            files.append(sheet + "/norm-checkpoints")
        files.extend([sheet + "/norm", ASSETS + "/reader"])
    if series == backward.SLUG:
        sheet = backward.ASSETS
        files = [ASSETS + "/art"]
        if art.n:
            files.extend([sheet + "/backward-reference", sheet + "/backward-model"])
        files.extend([sheet + "/backward", ASSETS + "/reader"])
    if art.slug == bigram.SLUG + "/sample":
        files.append(bigram.ASSETS + "/decoder")
    tags = "\n".join(f'<script src="{path}.js" defer></script>' for path in files)
    return head(lang=art.lang, title=f'{art.title} | {c["author"]}', description=art.description, path=art.path,
                alt_path=other.path, image=art.cover, image_alt=c["diagram"], og_type="article" if art.n else "website",
                extra_meta=tags, jsonld=[structured, breadcrumb_ld(crumbs)],
                feed=("/ar" if art.lang == "ar" else "") + "/articles/feed.xml",
                local_stylesheet=f"{sheet}/article.css") + nav(art.lang, other.path)


def breadcrumbs(crumbs, lang):
    items = "".join(f'<li><a href="{url}">{esc(label)}</a></li>' for label,url in crumbs[:-1])
    return f'<nav class="crumbs" aria-label="{UI[lang]["breadcrumb"]}"><ol>{items}<li aria-current="page">{esc(crumbs[-1][0])}</li></ol></nav>'


def byline(art, other):
    lang = art.lang
    c, ui = series_text(lang, art.slug.split("/")[0]), UI[lang]
    home = "/ar/" if lang == "ar" else "/"
    fact = f'{number(art.minutes, lang)} {ui["minRead"]}' if art.n else c["scope"]
    return f'''<div class="post-meta"><a class="post-meta__author" href="{home}#about">
        <img src="/assets/img/ibrahim-alobaid.jpg" width="44" height="44" alt=""><span><strong>{c["author"]}</strong>
        <span>{ui["authorRole"].split(" · ")[0]}</span></span></a>
        <time datetime="{art.date}">{fmt_date(art.date, lang)}</time><span>{fact}</span>
        <a class="post-meta__lang" href="{other.path}" lang="{other.lang}" hreflang="{other.lang}">{ui["readOther"]}</a></div>'''


def save(art, page):
    dest = ROOT / art.path.strip("/") / "index.html"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(page + footer(art.lang), encoding="utf-8")


def topic_index(parts, lang, series):
    ar = lang == "ar"
    hint = ("مثال: التنعيم، softmax" if ar else "Try smoothing or softmax") if series == bigram.SLUG else ("مثال: التدرّج، XOR" if ar else "Try gradient or XOR")
    if series == context.SLUG:
        hint = "مثال: التضمين، النافذة" if ar else "Try embedding or window"
    if series == norm.SLUG:
        hint = "مثال: الدفعة، المداخل" if ar else "Try batch or gradient"
    if series == backward.SLUG:
        hint = "مثال: التدرّج، الخسارة" if ar else "Try gradient or loss"
    groups = []
    for part in parts:
        links = "".join(f'<li><a href="{part.path}#{anchor}">{esc(title)}</a></li>' for anchor,title in part.toc)
        groups.append(f'<details><summary>{number(part.n,lang)} · {esc(part.title)}</summary><ul>{links}</ul></details>')
    return f'''<section class="wrap nn-index" id="topics"><h2 class="display">{'فهرس الموضوعات' if ar else 'Topic index'}</h2>
        <div class="nn-search" hidden><label for="nn-search">{'ابحث في عناوين الدروس' if ar else 'Search lesson topics'}</label>
        <input type="search" id="nn-search" placeholder="{hint}">
        <output aria-live="polite"></output></div>{"".join(groups)}</section>'''


def build_hub(hub, other, parts):
    lang = hub.lang
    c, ui = series_text(lang, hub.slug), UI[lang]
    home = "/ar/" if lang == "ar" else "/"
    crumbs = [(ui["home"], home), (ui["articles"], home+"articles/"), (hub.title, hub.path)]
    listing = [{"@type": "ListItem", "position": a.n, "url": a.url, "name": a.title} for a in parts]
    structured = {"@context": "https://schema.org", "@type": "CollectionPage", "url": hub.url,
                  "name": hub.title, "inLanguage": lang, "about": series_schema(hub),
                  "mainEntity": {"@type": "ItemList", "numberOfItems": len(parts), "itemListElement": listing}}
    page = opening(hub, other, crumbs, structured, ["reader"])
    if hub.slug == bigram.SLUG:
        plate = f'''<figure class="nn-plate bg-plate"><figcaption><span>{c["diagram"]}</span><bdi>p(j | i)</bdi></figcaption>
          <div id="bigram-hero"><img src="{bigram.ASSETS}/pairs.svg" alt="" width="640" height="336"></div>
          <div class="nn-transport"><div class="nn-modes"><button type="button" id="pair-next">{'الزوج التالي' if lang == 'ar' else 'Next pair'}</button></div>
          <output id="pair-status" dir="ltr" aria-live="polite"></output></div></figure>'''
    elif hub.slug in ILLUSTRATED:
        plate = ILLUSTRATED[hub.slug].hero(lang)
    else:
        diagram = (ROOT / ASSETS.lstrip("/") / "network.svg").read_text(encoding="utf-8")
        plate = f'''<figure class="nn-plate"><figcaption><span>{c["diagram"]}</span><bdi>MLP / 3–4–4–1</bdi></figcaption>{diagram}
       <div class="nn-transport"><div class="nn-modes"><button type="button" data-flow="forward" aria-pressed="true">{c["forward"]}</button>
       <button type="button" data-flow="backward" aria-pressed="false">{c["backward"]}</button></div>
       <p aria-live="polite" data-forward="{c["forward_note"]}" data-backward="{c["backward_note"]}">{c["forward_note"]}</p></div></figure>'''
    resources = bigram.reader_resources(parts, lang) if hub.slug == bigram.SLUG else ""
    if hub.slug in ILLUSTRATED:
        resources = ILLUSTRATED[hub.slug].resources(parts, lang)
    algorithms = ""
    if resources:
        label = "مسار الخوارزميات" if lang == "ar" else "Explore the algorithms"
        algorithms = f'<a class="link-u" href="#algorithms">{label}</a>'
    position = SERIES_ORDER.index(hub.slug)
    names = (("الدرس الأول", "الدرس الثاني", "الدرس الثالث", "الدرس الرابع", "الدرس الخامس") if lang == "ar"
             else ("Lesson one", "Lesson two", "Lesson three", "Lesson four", "Lesson five"))
    neighbors = []
    for i in (position-1, position+1):
        if 0 <= i < len(SERIES_ORDER):
            related = article(lang, SERIES_ORDER[i])
            neighbors.append(f'<a class="link-u" href="{related.path}">{names[i]} · {esc(related.title)}</a>')
    related_links = " · ".join(neighbors)
    cards = []
    for part in parts:
        key = part.meta["key"]
        illustration = (svg(illustrations(hub.slug, key, lang)[1][0]) if hub.slug == bigram.SLUG
                        else scene_image(key, thumbnail=True, assets=ILLUSTRATED[hub.slug].ASSETS if hub.slug in ILLUSTRATED else ASSETS))
        cards.append(f'''<li><a class="nn-card" id="{key}" href="{part.path}"><span class="nn-card__art">{illustration}</span>
            <div><span class="caps gold">{ui["articleOf"].format(n=number(part.n,lang), total=number(8,lang))}</span>
            <h3>{esc(part.title)}</h3><p>{esc(part.description)}</p></div></a></li>''')
    page += f'''<main id="main" class="nn-reader"><header id="top" class="nn-hero"><div class="wrap">
       {breadcrumbs(crumbs,lang)}<div class="nn-hero__grid"><div>
       <p class="caps gold nn-kicker">{c["topic"]} · {c["format"]}</p>
       <h1 class="post-hero__title">{c["opening"]} <em>{c["subject"]}</em></h1><p class="post-hero__dek">{hub.description}</p>
       <div class="nn-actions"><a class="btn btn--solid" href="{parts[0].path}">{c["read"]}</a>
       <a class="link-u" href="#roadmap">{c["sections"]}</a>
       <a class="link-u" href="#topics">{'فهرس الموضوعات' if lang == 'ar' else 'Topic index'}</a>{algorithms}</div></div>
       {plate}</div>
       {byline(hub,other)}</div></header>
       <section class="wrap nn-directory" id="roadmap"><h2 class="display">{c["sections"]}</h2><ol>{"".join(cards)}</ol></section>
       {topic_index(parts,lang,hub.slug)}{resources}<p class="wrap nn-related">{related_links}</p></main>'''
    save(hub, page)


def build_part(art, other, hub, parts):
    lang = art.lang
    ar = lang == "ar"
    c, ui = series_text(lang, hub.slug), UI[lang]
    lab_file = PYTHON_LAB
    dataset_link = ""
    if hub.slug == bigram.SLUG:
        lab_file = bigram.DOWNLOADS + "/bigram_lab.py"
        dataset_link = f'<a class="link-u" href="{bigram.DOWNLOADS}/names.txt" download>{"حمّل ملف الأسماء" if ar else "Download the names file"}</a>'
    if hub.slug == context.SLUG:
        lab_file = context.DOWNLOADS + "/context-lab.zip"
    elif hub.slug in (norm.SLUG, backward.SLUG):
        lab_file = ILLUSTRATED[hub.slug].ARCHIVE
    home = "/ar/" if ar else "/"
    progress = ui["articleOf"].format(n=number(art.n,lang), total=number(len(parts),lang))
    crumbs = [(ui["home"],home), (ui["articles"],home+"articles/"), (hub.title,hub.path), (progress,art.path)]
    structured = {"@context": "https://schema.org", "@type": "TechArticle", "url": art.url, "headline": art.title,
                  "author": PERSON, "inLanguage": lang, "datePublished": art.date, "description": art.description,
                  "image": SITE+art.cover, "position": art.n, "isPartOf": series_schema(hub),
                  "articleSection": [title for _,title in art.toc]}
    page = opening(art,other,crumbs,structured,["art","engine","labs","reader"])
    toc = "".join(f'<li><a href="#{anchor}">{esc(title)}</a></li>' for anchor,title in art.toc)
    previous = parts[art.n-2] if art.n>1 else hub
    following = parts[art.n] if art.n<len(parts) else hub
    page += f'''<main class="nn-reader" id="main"><article id="top">
      <header class="post-hero nn-part-head"><div class="post-hero__pattern pattern" aria-hidden="true"></div><div class="wrap post-hero__inner">
        {breadcrumbs(crumbs,lang)}<p class="post-hero__series caps"><a href="{hub.path}">{hub.title}</a><span class="dot"></span>{progress}</p>
        <h1 class="post-hero__title">{esc(art.title)}</h1><p class="post-hero__dek">{esc(art.description)}</p>
        <div class="nn-actions"><a class="link-u" href="#experiment">{'انتقل إلى المختبر' if ar else 'Jump to the lab'}</a>
        <a class="link-u" href="{lab_file}" download>{c["download"]}</a>{dataset_link}</div>{byline(art,other)}
      </div></header>
      <div class="post-layout wrap nn-layout"><aside class="toc"><details class="toc__box" open>
      <summary class="caps">{ui["onThisPage"]}</summary><ol>{toc}</ol></details></aside>
      <div class="prose nn-chapter" data-copy="{ui["copy"]}" data-copied="{ui["copied"]}">{art.body_html}
      <nav class="pn-wrap" aria-label="{c["sections"]}">
        <a class="pn" href="{previous.path}"><span class="pn__label caps">{ui["prev"] if previous.n else ui["seriesHub"]}</span><span class="pn__title">{esc(previous.title)}</span></a>
        <a class="pn pn--next" href="{following.path}"><span class="pn__label caps">{ui["next"] if following.n else ui["seriesHub"]}</span><span class="pn__title">{esc(following.title)}</span></a>
      </nav><a class="link-u" href="{hub.path}#roadmap">{c["sections"]}</a></div></div></article></main>'''
    save(art, page)
