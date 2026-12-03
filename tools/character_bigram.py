"""Editorial metadata and worked-example diagrams for the character bigram series."""
import json
from html import escape
from pathlib import Path
from math import log

from neural_figures import GOLD, GREEN, GRID, IVORY, box, chain, dot, label, line

SLUG = "character-bigram"
ASSETS = f"/articles/assets/{SLUG}"
DOWNLOADS = f"/articles/code/{SLUG}"
COVER = ASSETS + "/pairs.jpg"
TEXT = {
    "ar": {
        "title": "كيف يتعلّم نموذج الحرفين كتابة اسم؟", "opening": "كيف يتعلّم نموذج الحرفين", "subject": "كتابة اسم؟",
        "scope": "٨ مقالات · ١٧ تجربة تفاعلية", "topic": "نمذجة اللغة · الدرس الثاني", "diagram": "من حرف السياق إلى الحرف التالي",
        "dek": "اكتب اسمًا بين نقطتين. من أزواجه سنبني نموذج لغة يعدّ الحروف، ويولّد أسماءً جديدة، ويكشف بخسارته متى كان واثقًا أكثر مما ينبغي. ثم نعيد بناء النموذج نفسه بطبقة عصبية.",
        "card": "ثمانية مقالات تبدأ باسم واحد وتنتهي بتدريب نموذج من ملف يضمّ ٣٢٬٠٣٣ اسمًا. جرّب البحث عن الاسم الأرجح، وقارن أثر طول الذاكرة على أسماء محجوزة.",
    },
    "en": {
        "title": "How does a bigram model learn to write a name?", "opening": "How does a bigram model", "subject": "learn to write a name?",
        "scope": "8 articles · 17 interactive experiments", "topic": "Language modeling · Lesson two", "diagram": "From the current character to the next",
        "dek": "Write a name between two dots. Its pairs are enough to build a language model that counts letters, invents names and measures the cost of a confident mistake. Then rebuild it with a neural layer.",
        "card": "Eight articles from a single name to training with a corpus of 32,033 names. Decode the most probable name and measure how much a second character of memory helps on held-out names.",
    },
}


def reader_resources(parts, lang):
    ar = lang == "ar"
    terms = json.loads((Path(__file__).resolve().parents[1] / "src/articles/character-bigram/glossary.json").read_text("utf8"))
    entries = []
    for term in terms:
        title, meaning = term[lang]
        part = parts[term["chapter"] - 1]
        entries.append(f'<div><dt><a href="{part.path}">{escape(title)}</a></dt><dd>{escape(meaning)}</dd></div>')
    methods = []
    for part in parts:
        anchor, title = part.toc[-2]
        methods.append(f'<li><a href="{part.path}#{anchor}">{escape(title)}</a></li>')
    methods_title = "الخوارزميات والتجارب المقارنة" if ar else "Algorithms and comparative experiments"
    setup = ("احفظ الملفين في مجلّد واحد وشغّل الأمثلة من داخله باستخدام Python 3. تعمل التجارب بالمكتبة القياسية. ستجد مثالين إضافيين يستخدمان PyTorch في الجزأين الثالث والثامن."
             if ar else "Save both files in one folder and run the examples from that directory with Python 3. The experiments use the standard library. Parts three and eight also include optional PyTorch versions.")
    return f'''<section class="wrap bg-resources"><h2 class="display">{'شغّل الأمثلة على جهازك' if ar else 'Run the examples locally'}</h2>
        <p>{setup}</p><div class="nn-actions"><a class="link-u" href="{DOWNLOADS}/bigram_lab.py" download><bdi>bigram_lab.py</bdi></a>
        <a class="link-u" href="{DOWNLOADS}/names.txt" download><bdi>names.txt</bdi></a>
        <a class="link-u" href="https://github.com/karpathy/makemore">{'مصدر بيانات الأسماء' if ar else 'Names dataset source'}</a></div>
        <section id="algorithms" class="bg-method-index"><h3>{methods_title}</h3><ol class="bg-methods">{"".join(methods)}</ol></section>
        <details><summary>{'معجم نموذج الحرفين' if ar else 'Character bigram glossary'}</summary><dl>{"".join(entries)}</dl></details></section>'''


def decoder_figure(lang):
    ar = lang == "ar"
    title = "ابحث عن المسار الأرجح" if ar else "Decode the most probable path"
    length = "طول الاسم" if ar else "Name length"
    hint = ("اختر طولًا وتتبّع أفضل بادئة لكل حرف. الوصلة المتصلة هي الفائزة لكل وجهة. في الخطوة الأخيرة ندخل احتمال التوقّف."
            if ar else "Choose a length and follow the best prefix for each ending. Solid edges win for their destination. The last step includes the probability of stopping.")
    return f'''<figure class="nn-lab bg-decoder" id="decoder"><figcaption><span class="caps gold">Viterbi</span><strong>{title}</strong></figcaption>
        <p class="lab-intro">{hint}</p><div class="controls" data-decoder-controls hidden>
        <label>{length} <select data-length dir="ltr"><option>1</option><option selected>2</option><option>3</option><option>4</option><option>5</option></select></label>
        <button class="lab-button" type="button" data-back>{'السابق' if ar else 'Previous'}</button>
        <button class="lab-button" type="button" data-advance>{'التالي' if ar else 'Next'}</button>
        </div><div data-drawing></div><p class="lab-note" data-verdict aria-live="polite"></p>
        <noscript>{'لطول حرفين يفوز المسار ab باحتمال ٠٫١٠٨.' if ar else 'For two letters the winning path is ab with probability 0.108.'}</noscript></figure>'''


def frames(slug, lang):
    def t(ar, en):
        return ar if lang == "ar" else en

    rows = []
    if slug == "pairs":
        for step, (word, i) in enumerate([(w, j) for w in ("ab", "ca") for j in range(3)]):
            chars = "." + word + "."
            drawing = "".join(line(65 + 115*j, 96, 165 + 115*j, 96, GOLD if j == i else GRID) for j in range(3))
            drawing += "".join(box(65 + 115*j, 96, c, j in (i, i+1)) for j,c in enumerate(chars))
            drawing += dot(65 + 115*i, 57, GOLD) + dot(180 + 115*i, 57, GREEN)
            pair = chars[i:i+2]
            rows.append((drawing, t(f"السجل {1+step//3}، الاسم {word}. نضيف الزوج {pair} إلى الدفتر.",
                                    f"Record {1+step//3}, name {word}. Add the pair {pair} to the ledger.")))
    elif slug == "counts":
        symbols = ".ab"
        counts = [[0]*3 for _ in symbols]
        for word in ("aba","aa"):
            padded = "." + word + "."
            for a,b in zip(padded,padded[1:]):
                i,j = symbols.index(a),symbols.index(b)
                counts[i][j] += 1
                drawing = label(96,22,"i ↓   j →")
                for k,symbol in enumerate(symbols):
                    drawing += label(175+69*k,28,symbol) + label(105,65+45*k,symbol)
                for ri,row in enumerate(counts):
                    for cj,n in enumerate(row):
                        x,y=175+69*cj,60+45*ri
                        drawing += f'<rect x="{x-28}" y="{y-18}" width="56" height="34" fill="#28231a" stroke="{GOLD if (ri,cj)==(i,j) else GRID}"/>' + label(x,y+5,n)
                drawing += label(404,98,f"Σ = {sum(map(sum,counts))}",GREEN)
                rows.append((drawing,t(f"في الاسم {word} نزيد خلية الصفّ {a} والعمود {b}. قيمة الخلية الآن {counts[i][j]}.",
                                       f"In {word}, increment row {a}, column {b}. Its count is now {counts[i][j]}.")))
    elif slug == "rows":
        candidates=(.25,.5,.75,.9)
        losses=[-(3*log(p)+log(1-p))/4 for p in candidates]
        pts=[(74+105*i,145-90*v) for i,v in enumerate(losses)]
        for i,p in enumerate(candidates):
            drawing=line(44,148,433,148)+chain(pts,GOLD)+dot(*pts[i],GREEN,8)
            drawing+="".join(label(x,171,str(v)) for (x,_),v in zip(pts,candidates))
            drawing+=label(235,27,"−(3 ln p + ln(1−p)) / 4")
            rows.append((drawing,t(f"احتمال النهاية {p:g}. متوسط الكلفة {losses[i]:.4f} نات لكل انتقال.",
                                   f"End probability {p:g}. Mean cost {losses[i]:.4f} nats per transition.")))
    elif slug in ("sample","smooth"):
        values = (.5,1,2) if slug=="sample" else (2,20,200)
        for v in values:
            share = 3**(1/v)/(3**(1/v)+1) if slug=="sample" else v/(v+27)
            x=52+376*share
            drawing=line(52,92,428,92,GRID,16)+line(52,92,x,92,GOLD,16)+line(x,92,428,92,GREEN,16)+dot(x,92,IVORY,6)
            drawing+=label(52,131,"0")+label(428,131,"1")+label(240,42,f"{'T' if slug=='sample' else 'n'} = {v:g}")
            if slug=="sample":
                note=t(f"القطاع الذهبي نهاية الاسم ({share:.3f})، والأخضر الحرف v ({1-share:.3f}).",
                       f"Gold selects the end ({share:.3f}), green selects v ({1-share:.3f}).")
            else:
                note=t(f"وزن الدليل المرصود بالذهبي {share:.3f}، ووزن التوزيع المتساوي بالأخضر {1-share:.3f}.",
                       f"Weight on observed evidence in gold {share:.3f}, uniform weight in green {1-share:.3f}.")
            rows.append((drawing,note))
    elif slug == "score":
        pts=[]
        total=0
        for i,(pair,p) in enumerate(zip((".e","em","mm","ma","a."),(2/3,.5,.5,.5,.75))):
            total-=log(p)
            pts.append((57+90*i,148-38*total))
            drawing=line(51,149,433,149)+chain(pts,GOLD)+dot(*pts[-1],GREEN)
            drawing+="".join(label(x,175,s) for x,s in zip(range(57,420,90),(".e","em","mm","ma","a.")))
            rows.append((drawing,t(f"الزوج {pair} يضيف {-log(p):.3f} نات. إجمالي الكلفة حتى الآن {total:.3f}.",
                                   f"Pair {pair} adds {-log(p):.3f} nats. The running bill is {total:.3f}.")))
    elif slug == "logits":
        for shift in (0,1,1000):
            drawing=label(240,24,f"s + {shift}") + line(63,141,427,141)
            for x, m, tag in ((98,4,"."),(242,2,"v"),(386,1,"b")):
                h=18+50*log(m)
                drawing+=line(x,141,x,141-h,GOLD,9)+dot(x,141-h,GREEN)+label(x,127-h,f"{shift+log(m):.2f}")+label(x,172,tag)
            rows.append((drawing,t(f"الخط المرجعي عند {shift}. ارتفاع كل نقطة فوقه ثابت. نسبة احتمال النهاية إلى احتمال v تساوي ٢.",
                                   f"The baseline is {shift}. Heights above it stay fixed. The end-to-v odds remain two.")))
    elif slug == "fit":
        steps=(0,50,100,500)
        train=(3.295837,2.609538,2.537993,2.470268)
        dev=(3.295837,2.610754,2.539512,2.471745)
        xs=[65+350*k/500 for k in steps]
        for i,k in enumerate(steps):
            drawing=line(60,150,433,150)+line(60,150,60,21)+label(33,36,"3.3")+label(33,145,"2.45")
            for values,color in ((train,GOLD),(dev,GREEN)):
                pts=[(x,146-126*(v-2.45)) for x,v in zip(xs[:i+1],values)]
                drawing+=chain(pts,color)+dot(*pts[-1],color,4)
            drawing+="".join(label(x,174,k) for x,k in zip(xs,steps))
            rows.append((drawing,t(f"بعد {k} خطوة، خسارة التدريب {train[i]:.5f} والتحقّق {dev[i]:.5f}. يتقارب المنحنيان على هذا المقياس.",
                                   f"After {k} updates, training loss is {train[i]:.5f} and validation loss {dev[i]:.5f}. The curves nearly coincide at this scale.")))
    else:
        raise ValueError(f"Unknown bigram diagram {slug}")
    return rows
