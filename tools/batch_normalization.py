"""Illustrated lessons on initialization, training diagnostics and BatchNorm."""
import json
import math
from html import escape
from io import BytesIO
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from neural_figures import GOLD, GREEN, GRID, dot, label, line

SLUG = "batch-normalization"
ASSETS = "/articles/assets/" + SLUG
DOWNLOADS = "/articles/code/" + SLUG
ARCHIVE = DOWNLOADS + "/norm-lab.zip"
COVER = ASSETS + "/normalize.jpg"
DATE = "2026-12-04"
TEXT = {
    "ar": {
        "title": "كيف نضبط الإشارة داخل الشبكة؟", "opening": "كيف نضبط الإشارة", "subject": "داخل الشبكة؟",
        "topic": "تهيئة الأوزان وتطبيع الدفعات · الدرس الرابع", "scope": "٨ مقالات مصوّرة · ٨ مختبرات تفاعلية",
        "diagram": "تغيّر ميل التنشيط عند تغيير الوزن", "download": "حمّل مختبر بايثون وبياناته",
        "dek": "نعود إلى نموذج الأسماء قبل أول تحديث. لماذا يبدو واثقًا وهو لم يتعلّم بعد؟ راقب الإشارة والتدرّج في طبقتين، واضبط الأوزان، ثم ابنِ تطبيع الدفعات بيدك وادمجه في نموذج جاهز للتنبؤ.",
        "card": "من خسارة التخمين الأول إلى دمج طبقة التطبيع. اختبر أين يضعف التدرّج، وقارن أربع وصفات للتهيئة على الأسماء نفسها.",
    },
    "en": {
        "title": "How do we control the signal inside a network?", "opening": "How do we control the signal", "subject": "inside a network?",
        "topic": "Initialization and BatchNorm · Lesson four", "scope": "8 illustrated articles · 8 interactive labs",
        "diagram": "The activation slope as the weight changes", "download": "Download the Python lab and dataset",
        "dek": "Rewind the name model to its first prediction. Why is it confident before it has learned? Follow the signal and gradient through two layers, set the weight scales, then build and fold batch normalization for inference.",
        "card": "From the cost of a first guess to folding a normalization layer. Locate fading gradients and compare four initialization recipes on the same names.",
    },
}


def frames(key, lang):
    rows = []
    def add(title, names, values, ar, en):
        rows.append((title, names, values, ar if lang == "ar" else en))

    if key == "start":
        for scale in (0, 1, 4):
            weights = [math.exp(v*scale) for v in (1,0,-1,0)]
            p = [v/sum(weights) for v in weights]
            loss = -math.log(p[2])
            add(f"s = {scale}", "abcd", p, f"الهدف c ثابت. احتماله {p[2]:.4f} وخسارته {loss:.3f} نات.",
                f"The target stays c. Its probability is {p[2]:.4f} and its loss is {loss:.3f} nats.")
    elif key == "saturation":
        for z in (0, 1, 3):
            h = math.tanh(z)
            add(f"z = {z}", ("h", "dh/dz"), (h,1-h*h),
                "راقب العمود الثاني. يحدّد مقدار ما يصل من تدرّج وارد قيمته واحد.",
                "The second bar tells you how much of a unit upstream gradient gets through.")
    elif key == "fan-in":
        for n in (4, 16, 64):
            add(f"n = {n}", ("raw", "1/√n"), (math.sqrt(n),1),
                "ارتفاع العمود هو الانحراف المعياري النظري للمجموع مع مدخلات مستقلة متمركزة ذات تباين واحد.",
                "Height shows predicted preactivation standard deviation for independent centered unit-variance inputs.")
    elif key == "diagnose":
        text = (Path(__file__).resolve().parents[1] / ASSETS[1:] / "norm-checkpoints.js").read_text("utf8")
        runs = json.loads(text.split("=",1)[1].strip().rstrip(";"))
        for mode in ("raw","scaled","bn"):
            vals = [100*x["sat"] for x in runs[mode]["0"]["layers"]]
            add(mode, ("L1 %","L2 %"), vals,
                "نسبة التنشيطات التي تتجاوز قيمتها المطلقة ٠٫٩٧ في الدفعة الأولى من كل طبقة.",
                "Percentage of first-batch activations with absolute value above 0.97 in each layer.")
    elif key == "normalize":
        for title, vals, ar, en in [
            ("z", [2,4,6], "متوسط مدخلات الخاصية يساوي أربعة.", "The feature mean is four."),
            ("z − μ", [-2,0,2], "نطرح المتوسط من كل مثال مع الاحتفاظ بالإشارة.", "Subtract the mean while preserving the sign."),
            ("(z − μ)/σ", [-math.sqrt(1.5),0,math.sqrt(1.5)], "نقسم على جذر ٨/٣. في هذه الحركة نهمل إبسيلون لتسهيل الحساب.", "Divide by the square root of 8/3. This trace omits epsilon for the hand calculation.")]:
            add(title, ("A","B","C"), vals, ar,en)
    elif key == "affine":
        for scale, shift in ((1,0),(-2,1),(0,1)):
            add(f"γ = {scale}, β = {shift}", ("A","B","C"), [scale*x+shift for x in (-1,0,1)],
                "نطبّق المقياس والإزاحة على ثلاث قيم معيارية توضيحية هي −١ وصفر و١.",
                "Apply scale and shift to illustrative standardized inputs −1, 0 and 1.")
    elif key == "inference":
        running = 0
        for step, mu in enumerate((4,8,4),1):
            running = .5*running+.5*mu
            add(f"t = {step}, m = 0.5", ("batch μ","running μ"), (mu,running),
                "متوسط الدفعة الجديدة يأخذ نصف الوزن. يحتفظ السجل بالنصف الآخر من قيمته السابقة.",
                "The new mean gets half the weight. The buffer retains half of its previous value.")
    elif key == "fold":
        for x in (-1,0,3):
            value = (2*x-3)/math.sqrt(4+1e-5)*2-.5
            merged = (2*2/math.sqrt(4+1e-5))*x - 3*2/math.sqrt(4+1e-5)-.5
            add(f"x₁ = {x}, x₂ = 1", ("Linear + BN","Folded"), (value,merged),
                "المساران يعطيان القيمة نفسها قبل tanh على هذا المدخل، باستخدام إحصاءات مجمّدة.",
                "Both paths give the same pre-tanh value for this input using frozen statistics.")
    else:
        raise ValueError(key)
    low = min(0, min(min(row[2]) for row in rows))
    high = max(0, max(max(row[2]) for row in rows))
    def y(value):
        return 151 - 96 * (value-low) / (high-low)
    result = []
    for title, names, values, note in rows:
        drawing = label(240,24,title,GOLD) + line(52,y(0),428,y(0),GRID)
        for i, (name, value) in enumerate(zip(names,values)):
            x = 74 + (i+.5)*332/len(values)
            drawing += line(x,y(0),x,y(value),GREEN,9) + dot(x,y(value),GOLD,5)
            drawing += label(x, y(value)-9 if value>=0 else y(value)+17, f"{value:.3g}")
            drawing += label(x,188,name)
        result.append((drawing,note))
    return result


def hero(lang):
    return f'''<figure class="nn-plate bg-plate"><figcaption><span>{TEXT[lang]["diagram"]}</span><bdi>tanh(z)</bdi></figcaption>
      <div id="norm-hero"><img src="{ASSETS}/illustrations/saturation-600.webp" width="600" height="400" alt=""></div>
      <div class="nn-transport"><div class="nn-modes"><button type="button" id="change-gain">{'غيّر الوزن' if lang=="ar" else 'Change the weight'}</button></div>
      <output id="gain-status" aria-live="polite" dir="ltr"></output></div></figure>'''


def package_lab(root):
    folder = root / DOWNLOADS[1:]
    code = folder.parent
    files = (folder/"norm_lab.py", folder/"compare_scales.py", code/"character-context/context_lab.py",
             code/"character-bigram/bigram_lab.py", code/"character-bigram/names.txt")
    buffer = BytesIO()
    with ZipFile(buffer, "w") as archive:
        for path in files:
            archive.writestr(ZipInfo(path.name), path.read_text(encoding="utf8"), compress_type=ZIP_DEFLATED)
    (folder/"norm-lab.zip").write_bytes(buffer.getvalue())


def resources(parts, lang):
    ar = lang=="ar"
    links = "".join(f'<li><a href="{part.path}#worked-example">{escape(dict(part.toc)["worked-example"])}</a></li>' for part in parts)
    setup = ("فكّ ضغط الحزمة في مجلّد واحد وثبّت PyTorch في بيئة بايثون. يعيد الأمر الأول بناء قياسات المختبر من ملف الأسماء. ويعيد الثاني مقارنة مقياس الطبقات المخفية بمقياس الخرج عبر ثلاث تهيئات."
             if ar else "Extract the bundle into one folder and install PyTorch in your Python environment. The first command reproduces the dashboard from the names corpus. The second separates hidden and output scales across three initializations.")
    return f'''<section class="wrap bg-resources" id="algorithms"><h2 class="display">{'تجارب تحسبها بنفسك' if ar else 'Experiments to work through'}</h2>
      <ol class="bg-methods">{links}</ol><h3>{'تشغيل المختبر' if ar else 'Run the lab'}</h3><p>{setup}</p>
      <p dir="ltr"><code>python norm_lab.py</code><br><code>python compare_scales.py</code></p><div class="nn-actions">
      <a class="link-u" href="{ARCHIVE}" download>{TEXT[lang]["download"]}</a>
      <a class="link-u" href="https://pytorch.org/get-started/locally/">PyTorch</a>
      <a class="link-u" href="https://github.com/karpathy/makemore">{'مصدر بيانات الأسماء' if ar else 'Names corpus source'}</a></div></section>'''
