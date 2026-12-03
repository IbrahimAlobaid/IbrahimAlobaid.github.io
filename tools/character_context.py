"""The fixed-window character model, its teaching diagrams and reproducible experiments."""
from html import escape
from io import BytesIO
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from neural_figures import GOLD, GREEN, GRID, IVORY, dot, label, line

SLUG = "character-context"
ASSETS = "/articles/assets/" + SLUG
DOWNLOADS = "/articles/code/" + SLUG
COVER = ASSETS + "/window.jpg"
DATE = "2026-12-04"
TEXT = {
    "ar": {
        "title": "ماذا يتذكّر نموذج اللغة من الاسم؟", "opening": "ماذا يتذكّر نموذج اللغة", "subject": "من الاسم؟",
        "topic": "نمذجة اللغة · الدرس الثالث", "scope": "٨ مقالات مصوّرة · ٨ مختبرات تفاعلية",
        "diagram": "نافذة من ثلاثة حروف تتحرّك فوق اسم",
        "dek": "اكتب الحرفين mi ثم بدّلهما إلى li. آخر حرف واحد، لكن ما يأتي بعده قد يختلف. ابنِ شبكة تقرأ الحروف بالترتيب، ودرّبها، ثم اختبر متى تستحق الذاكرة الإضافية كلفتها.",
        "card": "من نافذة فوق اسم واحد إلى تجربة على ٣٢٬٠٣٣ اسمًا. تتبّع الحروف وهي تتحوّل إلى متجهات، وقارن نموذجين بميزانية متساوية، ثم ولّد اسمًا من الأوزان المدرَّبة.",
        "download": "حمّل مختبر بايثون وبياناته",
    },
    "en": {
        "title": "What does a language model remember about a name?", "opening": "What does a language model", "subject": "remember about a name?",
        "topic": "Language modeling · Lesson three", "scope": "8 illustrated articles · 8 interactive labs",
        "diagram": "A three-character window moving across a name",
        "dek": "Type mi, then try li. Both end in i, yet different letters may follow. Build a network that reads those letters in order, train it, and measure when extra memory earns its keep.",
        "card": "Slide a window over a single name, then test it on a corpus of 32,033. Trace letters into vectors, compare models with equal parameter budgets and sample a name from trained weights.",
        "download": "Download the Python lab and dataset",
    },
}

# Each frame reads from left to right. The caption explains the change from the previous frame.
TRACES = {
    "memory": [
        ("i", "l, l, n", "2/3", "نجمع كل مواضع i. يتبعها l مرتين من ثلاث.", "Pool every i. Two of the three successors are l."),
        ("mi", "l, l", "2/2", "احتفظ بالحرف السابق أيضًا. بعد mi تبقى مشاهدتان.", "Keep the preceding letter. After mi only two observations remain."),
        ("li", "n", "0/1", "بعد li يتغيّر العدّ. لم نرَ l في المشاهدة الوحيدة.", "After li the counts change. The single observation never produced l."),
    ],
    "window": [(ctx, y, f"{i}/5", f"قبل كشف الهدف {y} تقرأ الشبكة النافذة {ctx}.",
                f"Before revealing target {y}, the network reads window {ctx}.") for i,(ctx,y) in enumerate(
                    [("...", "e"), ("..e","m"), (".em","m"), ("emm","a"), ("mma",".")],1)],
    "embedding": [
        ("a", "(0, 0)", "0", "نثبّت a عند الأصل في خريطة تعليمية. الرقم الأخير هو بعدها عن نفسها.", "Anchor a at the origin of a toy map. Its distance from itself is zero."),
        ("e", "(3, 0)", "3", "ثلاث خطوات أفقية من a إلى e.", "From a to e takes three horizontal units."),
        ("i", "(3, 4)", "5", "المسافة المباشرة من a إلى i تساوي خمسة، وتر المثلث.", "The straight-line distance from a to i is five, the hypotenuse."),
    ],
    "hidden": [
        ("(a,b)", "(1,3)", "−1", "زن الموضع الأول باثنين والثاني بسالب واحد. الناتج قبل التنشيط سالب واحد.", "Weight the first slot by two and the second by minus one. The preactivation is −1."),
        ("(b,a)", "(3,1)", "5", "بتبديل الموضعين يصبح المجموع خمسة. استعملنا الأوزان نفسها.", "Swap the slots. The same weights now give five."),
        ("(a,a)", "(1,1)", "1", "عند تكرار الحرف يشارك صف واحد في الموضعين بأوزان موضعية مختلفة.", "With a repeated letter, one embedding row occupies two differently weighted slots."),
    ],
    "objective": [
        ("p = 0.9", "−ln(p)", "0.105", "احتمال كبير للحرف الصحيح يكلّف قليلًا.", "A high probability for the observed character costs little."),
        ("p = 0.5", "−ln(p)", "0.693", "تراجع الاحتمال إلى النصف يرفع الكلفة.", "An observed probability of one half has a higher cost."),
        ("p = 0.01", "−ln(p)", "4.605", "هنا كانت الشبكة شبه متأكدة من جواب آخر.", "The network was nearly certain of a different answer."),
    ],
    "updates": [
        ("w = 0", "g = −4", "w → 1", "لدالة الكلفة (w−2)² وخطوة ربع، يدفعنا التدرّج من صفر إلى واحد.", "For loss (w−2)² and rate ¼, the gradient takes us from zero to one."),
        ("w = 1", "g = −2", "w → 1.5", "اقتربنا من القاع فصغرت الخطوة رغم ثبات معدل التعلّم.", "Closer to the minimum, the step shrinks at the same learning rate."),
        ("w = 1.5", "g = −1", "w → 1.75", "قِس الكلفة مجددًا بعد التحديث. أصبحت 0.0625.", "Measure loss after the update. It is now 0.0625."),
    ],
    "validation": [
        ("k = 1", "H = 34", "1101", "نعدّ الأوزان والانحيازات وصفوف التضمين كلها.", "Count all weights, biases and embedding rows."),
        ("k = 3", "H = 34", "1237", "أضفنا موضعين مع تثبيت العرض، فازدادت الميزانية.", "Two extra positions at the same hidden width increase the budget."),
        ("k = 3", "H = 30", "1101", "نضيّق الطبقة حتى نستطيع مقارنة النموذجين بميزانية متساوية.", "Narrow the hidden layer to compare both models on an equal budget."),
    ],
    "generate": [
        ("a: .55", "Σ = .55", "a", "ابدأ بالأكثر احتمالًا. لم نصل إلى كتلة 0.8 بعد.", "Start with the most likely letter. The retained mass is below 0.8."),
        ("b: .30", "Σ = .85", "a, b", "بإضافة الحرف الثاني تجاوزنا العتبة، فتكتمل النواة.", "The second letter takes us past the threshold and completes the nucleus."),
        ("a: 11/17", "b: 6/17", "Σ = 1", "أعد التطبيع على الحرفين ثم اسحب من التوزيع الجديد.", "Renormalize over the retained pair and draw from the new distribution."),
    ],
}


def frames(key, lang):
    rows = []
    for i, (left, middle, right, ar, en) in enumerate(TRACES[key]):
        drawing = line(74,94,408,94,GRID,2)
        for x, value in zip((79,240,401),(left,middle,right)):
            drawing += f'<rect x="{x-65}" y="66" width="130" height="56" rx="6" fill="#201d17" stroke="{GOLD}"/>'
            drawing += label(x,101,value,IVORY)
        for j in range(len(TRACES[key])):
            drawing += dot(240 + (j-(len(TRACES[key])-1)/2)*19,153,GREEN if i==j else GRID,4)
        rows.append((drawing, ar if lang=="ar" else en))
    return rows


def hero(lang):
    ar = lang == "ar"
    return f'''<figure class="nn-plate bg-plate"><figcaption><span>{TEXT[lang]["diagram"]}</span><bdi>emma</bdi></figcaption>
       <div id="context-hero"><img src="{ASSETS}/illustrations/window-600.webp" width="600" height="400" alt=""></div>
       <div class="nn-transport"><div class="nn-modes"><button type="button" id="ctx-next">{'حرّك النافذة' if ar else 'Slide the window'}</button></div>
       <output id="ctx-status" dir="ltr" aria-live="polite"></output></div></figure>'''


def package_lab(root):
    folder = root / DOWNLOADS.lstrip("/")
    shared = root / "articles/code/character-bigram"
    buffer = BytesIO()
    with ZipFile(buffer, "w") as archive:
        for path in (folder / "compare_contexts.py", folder / "context_lab.py",
                     shared / "names.txt", shared / "bigram_lab.py"):
            archive.writestr(ZipInfo(path.name), path.read_text(encoding="utf8"), compress_type=ZIP_DEFLATED)
    (folder / "context-lab.zip").write_bytes(buffer.getvalue())


def resources(parts, lang):
    ar = lang == "ar"
    links = "".join(f'<li><a href="{p.path}#worked-example">{escape(next(title for key,title in p.toc if key=="worked-example"))}</a></li>' for p in parts)
    setup = ("فكّ ضغط الحزمة. تتضمن بيانات الأسماء وملفّي النموذج وتجربة المقارنة. شغّل المقاطع في مجلّد الملفات باستخدام Python 3.10 أو أحدث. للمقاطع التي تستورد torch ثبّت PyTorch، ثم نفّذ الأمر الأول لإعادة التدريب، والثاني للمقارنة بثلاث بذور."
             if ar else "Unzip the bundle and run the snippets in that folder with Python 3.10 or newer. It includes the names, the two model modules and the comparison experiment. Install PyTorch for snippets that import torch. The first command reproduces training and the second compares three seeds.")
    return f'''<section class="wrap bg-resources" id="algorithms"><h2 class="display">{'تجارب تحسبها بنفسك' if ar else 'Experiments you can calculate yourself'}</h2>
        <ol class="bg-methods">{links}</ol><h3>{'تشغيل المختبر' if ar else 'Run the lab'}</h3><p>{setup}</p>
        <p dir="ltr"><code>python context_lab.py</code><br><code>python compare_contexts.py</code></p><div class="nn-actions">
        <a class="link-u" download href="{DOWNLOADS}/context-lab.zip">{TEXT[lang]["download"]}</a>
        <a class="link-u" href="https://pytorch.org/get-started/locally/">PyTorch</a>
        <a class="link-u" href="https://github.com/karpathy/makemore">{'مصدر بيانات الأسماء' if ar else 'Names corpus source'}</a></div></section>'''
