"""Small worked examples for the illustrated introductions."""
from neural_figures import GOLD, GREEN, GRID, IVORY, box, chain, dot, label, line


def fork(left, upper, lower, right, active=(True, True)):
    drawing = ""
    for y, on in zip((52, 140), active):
        color = GOLD if on else GRID
        drawing += line(102, 96, 200, y, color, 2) + line(280, y, 378, 96, color, 2)
    return (drawing + box(64, 96, left) + box(240, 52, upper, active[0])
            + box(240, 140, lower, active[1]) + box(416, 96, right))


def example_frames(slug, lang):
    def t(ar, en):
        return ar if lang == "ar" else en

    rows = []
    if slug == "slope":
        def height(x):
            return 100 + .5*x + .25*x*x

        def at(x):
            return 55 + 88*x, 151 - 19*(height(x)-100)

        trail = chain([at(i/20) for i in range(81)], GOLD, 2.7)
        for left, right in ((0, 2), (2, 4), (2, 3), (2, 2.2)):
            slope = (height(right)-height(left))/(right-left)
            drawing = line(50, 152, 440, 152) + line(55, 157, 55, 20) + trail
            drawing += line(*at(left), *at(right), GREEN, 3) + dot(*at(left), GREEN) + dot(*at(right), GREEN)
            drawing += label(42, 148, "100") + label(39, 40, "106") + label(446, 175, "x (m)")
            drawing += "".join(label(at(x)[0], 174, x) for x in (0, 2, 4))
            rows.append((drawing, t(f"من الموضع {left:g} إلى {right:g} يرتفع الطريق {height(right)-height(left):g} متر. الميل المتوسط {slope:g}.",
                                    f"From {left:g} to {right:g} metres the trail rises {height(right)-height(left):g} metres. Average slope {slope:g}.")))
    elif slug == "graph":
        for p, c in ((4, 5), (4, 6), (5, 5), (5, 6)):
            total = p*c + 3
            drawing = line(95, 94, 200, 94, GOLD, 2) + line(280, 94, 390, 94, GOLD, 2)
            drawing += box(65, 94, f"{p} × {c}") + box(240, 94, f"{p*c} + 3") + box(415, 94, total)
            drawing += label(240, 150, "S = pc + r")
            rows.append((drawing,t(f"{c} نسخ، وفي كل نسخة {p} ورقات. بعد إضافة الاحتياط يصبح المجموع {total}، والفرق عن الأصل {total-23}.",
                                   f"{c} copies with {p} sheets each. Adding the reserve gives {total}, a change of {total-23} from the original.")))
    elif slug == "backprop":
        for first, second, text_ar, text_en in (
            (True, False, "أعد أثر الفرع الأول إلى القرص. يعطي وحدتين من الناتج لكل درجة ضبط.", "Follow the first branch back. It contributes two output units per dial tick."),
            (False, True, "أعد أثر الفرع الثاني إلى القرص. مساهمته ثلاث وحدات لكل درجة ضبط.", "Follow the second branch back. It contributes three units per tick."),
            (True, True, "يجتمع المساران عند القرص. عُشر درجة يضيف نصف وحدة إلى المجموع.", "The paths meet at the dial. One tenth of a tick adds half a unit to the total.")):
            drawing = fork("w", "2 × w", "3 × w", "y", (first, second))
            drawing += label(240, 180, f"dy/dw = {(2 if first else 0) + (3 if second else 0)}" if first and second else ("+2" if first else "+3"), GREEN)
            rows.append((drawing, t(text_ar, text_en)))
    elif slug == "neuron":
        for sun, wind in ((0, 0), (1, 0), (1, 1), (0, 1)):
            score = 2*sun - 3*wind - 1
            drawing = label(240, 35, f"2 × {sun} − 3 × {wind} − 1 = {score}")
            drawing += line(60, 103, 423, 103, GRID, 3)
            for n in range(-4, 3):
                x = 72 + 55*(n+4)
                drawing += line(x, 96, x, 112) + label(x, 143, n)
            drawing += dot(72 + 55*(score+4), 103, GREEN if score > 0 else GOLD, 9)
            rows.append((drawing,t(f"إشارة الشمس {sun} وإشارة الرياح {wind}. الدرجة {score}، ولذلك " + ("تفتح المظلة." if score>0 else "تبقى المظلة مطوية."),
                                   f"Sun signal {sun}, wind signal {wind}. The score is {score}, so the awning " + ("opens." if score>0 else "stays folded."))))
    elif slug == "autograd":
        for use in range(1, 4):
            drawing = ""
            for i, (y, contribution) in enumerate(((40, 3), (96, 3), (152, 6))):
                color = GREEN if i < use else GRID
                drawing += line(95, 96, 205, y, color, 2) + line(275, y, 386, 96, color, 2)
                drawing += box(240, y, f"+{contribution}", i < use)
            accumulated = (3, 6, 12)[use-1]
            drawing += box(65, 96, f"∑ = {accumulated}") + box(415, 96, "y = ux")
            rows.append((drawing,t(("يعود ثلاثة عبر الموضع الأول في الجمع.", "يعود ثلاثة أخرى عبر الموضع الثاني في الجمع.", "يصل ستة عبر الاستعمال المباشر في الضرب. مجموع المساهمات اثنا عشر.")[use-1],
                                   ("Three returns through the first use in the addition.", "Another three returns through the second use in the addition.", "Six returns through direct use in the multiplication. The contributions sum to twelve.")[use-1])))
    elif slug == "operations":
        for x in (2, 2.01, 2.1, 2.5):
            a, b = x*x + 2*x, x*x + 4
            drawing = fork(f"x = {x:g}", f"{a:.4f}", f"{b:.4f}", "Δ")
            drawing += label(240, 179, f"Δ = {a-b:.4f}", GREEN)
            rows.append((drawing,t(f"المدخل {x:g}. في الأعلى القاعدة الصحيحة، وفي الأسفل النسخة ذات الثابت. الفرق بين المخرجين {a-b:.4f}.",
                                   f"Input {x:g}. The correct rule is above and the fixed-four version below. Their outputs differ by {a-b:.4f}.")))
    elif slug == "layers":
        for x in (3, 5, 7):
            excess, shortfall = max(0, x-5), max(0, 5-x)
            drawing = fork(f"x = {x}", f"+ {excess}", f"+ {shortfall}", excess+shortfall, (excess>0, shortfall>0))
            rows.append((drawing,t(f"الطول {x} سم. الزيادة في الفرع العلوي {excess}، والنقص في السفلي {shortfall}. الانحراف {excess+shortfall} سم.",
                                   f"Length {x} cm. Upper branch excess {excess}, lower branch shortfall {shortfall}. Deviation {excess+shortfall} cm.")))
    elif slug == "training":
        weights = (0, 1, 1.5, 1.75)
        for i, w in enumerate(weights):
            drawing = line(62, 151, 436, 151) + line(62, 151, 62, 17)
            drawing += label(38, 154, "0") + label(38, 31, "10")
            for target, color in ((2, GOLD), (1.5, GREEN)):
                pts = [(62+112*j, 149-12*2.5*(v-target)**2) for j,v in enumerate(weights[:i+1])]
                drawing += chain(pts, color, 2.5) + dot(*pts[-1], color)
            drawing += "".join(label(62+112*j, 177, j) for j in range(4))
            train, valid = 2.5*(w-2)**2, 2.5*(w-1.5)**2
            rows.append((drawing,t(f"الخطوة {i}، الوزن {w:g}. خسارة التدريب {train:g} وخسارة التحقّق {valid:g}.",
                                   f"Step {i}, weight {w:g}. Training loss {train:g}, validation loss {valid:g}.")))
    else:
        raise ValueError(f"Missing worked example {slug}")
    return rows
