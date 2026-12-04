"""Editorial content and teaching diagrams for the manual backpropagation series."""
from html import escape
from io import BytesIO
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from neural_figures import trace_frames

SLUG = "manual-backpropagation"
ASSETS = "/articles/assets/" + SLUG
DOWNLOADS = "/articles/code/" + SLUG
ARCHIVE = DOWNLOADS + "/backward-lab.zip"
COVER = ASSETS + "/trace.jpg"
DATE = "2026-12-05"
TEXT = {
    "ar": {
        "title": "كيف يعود التدرّج من الخسارة إلى الحرف؟", "opening": "كيف يعود التدرّج", "subject": "من الخسارة إلى الحرف؟",
        "topic": "الانتشار العكسي اليدوي · الدرس الخامس", "scope": "٨ مقالات مصوّرة · ٨ مختبرات تفاعلية",
        "diagram": "عودة التدرّج إلى متغيّر له مساران", "download": "حمّل مختبر بايثون وبياناته",
        "dek": "تنبّأ نموذج الأسماء بالحرف الخطأ. كيف نعرف أي وزن نعدّل وبأي مقدار؟ ارجع من رقم الخسارة عبر الطبقات، واجمع أثر الحرف المتكرّر، ثم درّب الشبكة بالمشتقات التي حسبتها.",
        "card": "ثماني مقالات تشتقّ الانتشار العكسي لشبكة حروف. اختبر الحساب يدويًا مقابل PyTorch والفروق العددية، ثم تتبّع أثره في أوزان النموذج.",
    },
    "en": {
        "title": "How does a gradient travel from loss back to a letter?", "opening": "How does a gradient travel", "subject": "from loss back to a letter?",
        "topic": "Manual backpropagation · Lesson five", "scope": "8 illustrated articles · 8 interactive labs",
        "diagram": "A gradient returning to a variable along two paths", "download": "Download the Python lab and dataset",
        "dek": "The name model predicted the wrong letter. Which weights should move, and by how much? Trace one loss backward, collect the contributions of a repeated character, then train with the derivatives you calculated.",
        "card": "Derive a character network’s backward pass in eight articles. Compare your gradients with PyTorch and numerical checks, then follow them into the trained weights.",
    },
}

TRACES = {
    "trace": [
        ("a=2, b=3", "q=ab+a", "q=8", "نثبّت قيم التمرير الأمامي أولًا.", "Save the forward values first."),
        ("L=q²", "2q", "16", "يصل إلى q تدرّج مقداره ١٦.", "The gradient reaching q is sixteen."),
        ("a → q", "a → u → q", "16+48=64", "سلك المتغير a مسارين؛ نجمع الأثرين عنده.", "Variable a was used twice. Add both returning signals."),
    ],
    "loss": [
        ("z=(0,0)", "softmax", "(.5, .5)", "تتقاسم الفئتان الاحتمال بالتساوي.", "The two classes share equal probability."),
        ("target=0", "p − y", "(−.5, .5)", "نطرح واحدًا في موضع الهدف فقط.", "Subtract one only at the target."),
        ("B=2", "(p − y)/B", "(−.25, .25)", "هذه مساهمة هذا الصف في متوسط خسارتي مثالين.", "This row contributes to the mean loss over two examples."),
    ],
    "linear": [
        ("h₁=2", "g₁=3", "2×3=6", "المثال الأول يدفع الوزن المشترك في الاتجاه الموجب.", "The first example contributes a positive term to the shared weight gradient."),
        ("h₂=4", "g₂=−1", "4×(−1)=−4", "الإشارة القادمة من المثال الثاني معاكسة.", "The second example sends the opposite signal."),
        ("∂L/∂w", "6−4", "2", "نجمع بعد أن نزِن إشارة كل مثال بمدخله.", "Add after weighting each example’s signal by its input."),
    ],
    "affine": [
        ("N=(−1,0,1)", "g=(2,3,5)", "γ=2", "لدينا معاملان مشتركان بين الصفوف الثلاثة.", "Two affine parameters are shared by three rows."),
        ("∂L/∂β", "2+3+5", "10", "تجمع الإزاحة الإشارات الواردة مباشرة.", "The offset sums the incoming signals directly."),
        ("∂L/∂γ", "−2+0+5", "3", "يأخذ المقياس إشارة كل صف مضروبة في قيمته المعيارية.", "The scale weights each signal by its standardized input."),
    ],
    "variance": [
        ("z=(2,4,6)", "μ=4", "D=(−2,0,2)", "يظهر المتوسط في حساب القيم الثلاث جميعًا.", "All three centered values use the same mean."),
        ("ΣD²=8", "m=B=3", "v=8/3", "في التباين غير المصحّح نقسم على ثلاثة.", "Uncorrected variance divides by three."),
        ("ΣD²=8", "m=B−1=2", "v=4", "تغيير المقام يغيّر الدالة الأمامية والمشتقة الواجب فحصها.", "Changing the divisor changes the forward function and the derivative to verify."),
    ],
    "lookup": [
        ("id=1", "0 + 2", "C̄₁=2", "نكتب مساهمة الزيارة الأولى في الصفّ المشترك.", "Add the first visit to its shared row."),
        ("id=1", "2 − 3", "C̄₁=−1", "الإشارة التالية تقلّل المجموع.", "The next visit reduces the accumulated value."),
        ("id=1", "−1 + 4", "C̄₁=3", "تضمّن الصف أثر الزيارات الثلاث. كتابة آخر قيمة وحدها تعطي أربعة.", "The row now includes all three visits. Overwriting would give four."),
    ],
    "check": [
        ("f(x)=x³", "x=2", "f′=12", "نختار دالة نعرف ميلها للتحقق من أداة الفحص.", "Use a known slope to calibrate the checker."),
        ("δ=.1", "central", "12.01", "الفارق المركزي يساوي ١٢ زائد مربع الخطوة حسابيًا.", "In exact arithmetic the centered estimate is twelve plus the squared step."),
        ("δ=.01", "central", "12.0001", "تصغير الخطوة عشر مرات يقلّل خطأ التقريب مئة مرة هنا.", "A tenfold smaller step cuts this truncation error a hundredfold."),
    ],
    "train": [
        ("w=2", "L=w²/2", "g=2", "احسب الميل عند الوزن الحالي.", "Evaluate the gradient at the current weight."),
        ("η=.25", "2−.25×2", "w=1.5", "غيّر الوزن مرة واحدة بعد اكتمال الاشتقاق.", "Move the weight once after all derivatives are ready."),
        ("w=1.5", "g=1.5", "w=1.125", "نعيد حساب الميل عند الحالة الجديدة.", "Recompute the gradient at the new state."),
    ],
}


def frames(key, lang):
    return trace_frames(TRACES[key], lang)


def hero(lang):
    return f'''<figure class="nn-plate bg-plate"><figcaption><span>{TEXT[lang]["diagram"]}</span><bdi>L = (ab + a)²</bdi></figcaption>
      <div id="bw-hero"><img src="{ASSETS}/illustrations/trace-600.webp" width="600" height="400" alt=""></div>
      <div class="nn-transport"><div class="nn-modes"><button type="button" id="bw-next">{'اتبع التدرّج' if lang == 'ar' else 'Trace the gradient'}</button></div>
      <output id="bw-status" dir="ltr" aria-live="polite"></output></div></figure>'''


def package_lab(root):
    folder = root / DOWNLOADS[1:]
    shared = folder.parent
    files = (folder/"backward_lab.py", folder/"audit_gradients.py", shared/"character-context/context_lab.py",
             shared/"character-bigram/bigram_lab.py", shared/"character-bigram/names.txt")
    buffer = BytesIO()
    with ZipFile(buffer, "w") as archive:
        for path in files:
            archive.writestr(ZipInfo(path.name), path.read_text(encoding="utf8"), compress_type=ZIP_DEFLATED)
    (folder/"backward-lab.zip").write_bytes(buffer.getvalue())


def resources(parts, lang):
    ar = lang == "ar"
    links = "".join(f'<li><a href="{part.path}#worked-example">{escape(dict(part.toc)["worked-example"])}</a></li>' for part in parts)
    setup = ("فكّ ضغط الحزمة وثبّت PyTorch. يقارن الأمر الأول المشتقات بالمرجع الآلي، ويختبر الثاني ثلاث قواعد اشتقاق خاطئة، ويدرّب الثالث النموذج على الأسماء. شغّل الأوامر من مجلّد الحزمة."
             if ar else "Unzip the bundle and install PyTorch. The first command checks the manual gradients, the second examines three incorrect backward rules, and the third trains on names. Run each from the extracted folder.")
    return f'''<section class="wrap bg-resources" id="algorithms"><h2 class="display">{'تجارب تحسبها بنفسك' if ar else 'Experiments to work through'}</h2>
      <ol class="bg-methods">{links}</ol><h3>{'تشغيل المختبر' if ar else 'Run the lab'}</h3><p>{setup}</p>
      <p dir="ltr"><code>python backward_lab.py</code><br><code>python audit_gradients.py</code><br><code>python backward_lab.py --names names.txt</code></p>
      <div class="nn-actions"><a class="link-u" href="{ARCHIVE}" download>{TEXT[lang]["download"]}</a>
      <a class="link-u" href="https://pytorch.org/get-started/locally/">PyTorch</a>
      <a class="link-u" href="https://github.com/karpathy/makemore">{'مصدر الأسماء' if ar else 'Names corpus source'}</a></div></section>'''
