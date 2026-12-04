"""Small, deterministic teaching diagrams for the eight neural network chapters."""
from html import escape


GOLD = "#e1bd76"
GREEN = "#95c5b4"
GRID = "#68583d"
IVORY = "#eee4cf"


def line(x, y, u, v, color=GRID, width=1.3, dashed=False):
    dash = ' stroke-dasharray="4 5"' if dashed else ""
    return f'<path d="M{x:.2f} {y:.2f}L{u:.2f} {v:.2f}" fill="none" stroke="{color}" stroke-width="{width}"{dash}/>'


def dot(x, y, color=GOLD, r=5):
    return f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r}" fill="{color}" stroke="#19160f" stroke-width="2"/>'


def label(x, y, value, color=IVORY):
    return f'<text x="{x}" y="{y}" text-anchor="middle" fill="{color}" font-family="Georgia,serif" font-size="16">{escape(str(value))}</text>'


def chain(points, color, width=2):
    return "".join(line(*a, *b, color, width) for a, b in zip(points, points[1:]))


def box(x, y, value, active=True):
    color = GOLD if active else GRID
    return f'<rect x="{x-40}" y="{y-15}" width="80" height="30" rx="6" fill="#252016" stroke="{color}"/>' + label(x,y+5,value)


def frames(slug, lang):
    def t(ar, en):
        return ar if lang == "ar" else en

    rows = []
    if slug == "slope":
        for h in (1, .5, .25, .125):
            x, y = 200*h, 110*h
            drawing = line(22,153,455,153) + line(240,164,240,18)
            drawing += chain([(40,43),(240,153),(440,43)], GOLD)
            drawing += line(240-x,153-y,240+x,153-y,GREEN,2.5,True)
            drawing += dot(240-x,153-y,GREEN) + dot(240+x,153-y,GREEN) + dot(240,153)
            drawing += label(65,24,"|x|") + label(240,185,"0") + label(426,185,"x")
            rows.append((drawing,t(f"الدفعة {h:g}. ميل القاطع الأخضر صفر، والميلان على جانبي الزاوية −1 و+1.",
                                   f"Step {h:g}. The green secant has slope zero. The two sides have slopes −1 and +1.")))
    elif slug == "graph":
        def point(tau):
            return 52 + 365*tau/.1, 151 - 112*(tau/.1)**2
        for tau in (.1,.075,.05,.025,0):
            x,y=point(tau)
            drawing = line(52,157,52,18) + line(52,151,446,151,GREEN,2,True)
            drawing += chain([point(i/500) for i in range(51)],GOLD) + line(x,y,x,151,IVORY,1,True) + dot(x,y)
            drawing += label(33,155,"4") + label(52,181,"0") + label(414,181,"0.1") + label(454,180,"t")
            rows.append((drawing,t(f"عند t = {tau:g} يتوقّع التدرّج قيمة 4. تعطي الدالة {4+6*tau*tau:g}. الفارق من حاصل ضرب الدفعتين.",
                                   f"At t = {tau:g}, the linear prediction is 4. The function gives {4+6*tau*tau:g}. The gap is the product of the two changes.")))
    elif slug == "backprop":
        for w in (0,.25,.4,.5,1):
            g, p = 4*(2*w-1), 2*w
            total = round(g + p, 10)
            drawing = line(88,97,234,49,GOLD,2) + line(88,97,234,149,GREEN,2)
            drawing += line(234,49,401,97,GOLD,2) + line(234,149,401,97,GREEN,2)
            drawing += box(68,97,f"w = {w:g}") + box(231,48,f"{g:+g}") + box(231,146,f"{p:+g}") + box(410,97,f"Σ = {total:g}")
            drawing += label(231,22,"4(2w − 1)",GOLD) + label(231,185,"2w",GREEN)
            rows.append((drawing,t(f"مساهمة البيانات {g:g}، ومساهمة الجزاء {p:g}. مشتق الخسارة الكلية {total:g}.",
                                   f"Data contribution {g:g}, penalty contribution {p:g}. Total loss derivative {total:g}.")))
    elif slug == "neuron":
        for bias in (-1,-.5,0,.5,1):
            def point(x,y):
                return 100+80*x, 149-44*y
            drawing = line(49,149,428,149) + line(100,173,100,14)
            lo,hi = max(-.5,-.5-bias),min(3.25,3-bias)
            drawing += line(*point(lo,lo+bias),*point(hi,hi+bias),GOLD,2.5)
            score=1-1.5+bias
            drawing += dot(*point(1,1.5),GREEN,7) + label(205,74,"(1, 1.5)") + label(424,171,"x₁") + label(82,25,"x₂")
            rows.append((drawing,t(f"الانحياز {bias:g} والمجموع {score:g}. "+("تقع القطعة على الحد." if score==0 else "القطعة في الجهة الموجبة." if score>0 else "القطعة في الجهة السالبة."),
                                   f"Bias {bias:g}, weighted sum {score:g}. "+("The part lies on the boundary." if score==0 else "The part is on the positive side." if score>0 else "The part is on the negative side."))))
    elif slug == "autograd":
        notes = [
            t("يمرّ العدد 3 في فرع التربيع وفي الوصلة المباشرة. الخرج 12.","The input 3 feeds the square and the direct branch. The output is 12."),
            t("يرجع 6 عبر التربيع و1 عبر الجمع. يصل إلى x مجموع قدره 7.","The square returns 6 and the direct addition returns 1. The total at x is 7."),
            t("انسخ قيمة 9 إلى ورقة جديدة. بقي الخرج 12 وانقطعت وصلة التربيع.","Copy the value 9 into a new leaf. The output stays 12 while the square loses its connection."),
            t("يرجع الآن 1 عبر الجمع وحده. اختبار المشتق يكشف الوصلة المفقودة.","Only the direct addition now sends back 1. A gradient test reveals the broken connection.")]
        for i,note in enumerate(notes):
            attached=i<2
            drawing=line(83,123,232,48, GOLD if attached else GRID,2,not attached) + line(232,48,407,123,GOLD,2)
            drawing+=line(83,123,407,123,GREEN,2) + box(75,123,"x = 3") + box(232,48,"x² = 9" if attached else "9") + box(406,123,"y = 12")
            drawing+=label(240,171,["x² + x","dy/dx = 6 + 1","9 + x","dy/dx = 1"][i])
            rows.append((drawing,note))
    elif slug == "operations":
        center=.05
        def point(x,y):
            return 232+600*x,148-425*y
        for h in (.2,.1,.05,.01):
            a,b=center-h,center+h
            u,v=max(0,a),max(0,b)
            drawing=line(25,148,445,148)+line(232,166,232,18)
            drawing+=chain([point(-.3,0),point(0,0),point(.3,.3)],GOLD)
            drawing+=line(*point(a,u),*point(b,v),GREEN,3,True)+dot(*point(a,u),GREEN)+dot(*point(b,v),GREEN)
            drawing+=label(233,178,"0")+label(439,178,"x")+label(66,34,"ReLU(x)")
            rows.append((drawing,t(f"المركز 0.05 والدفعة {h:g}. عينتا الطرفين {a:.2f} و{b:.2f}، والميل المقاس {(v-u)/(2*h):g}.",
                                   f"Centre 0.05, step {h:g}. Endpoints {a:.2f} and {b:.2f} give a measured slope of {(v-u)/(2*h):g}.")))
    elif slug == "layers":
        for a,b in ((0,0),(0,1),(1,0),(1,1)):
            h1,h2=max(0,a-b),max(0,b-a)
            drawing = "".join(line(65,y,234,v) for y in (56,134) for v in (56,134))
            drawing+=line(234,56,406,95,GOLD if h1 else GRID,2)+line(234,134,406,95,GREEN if h2 else GRID,2)
            drawing+=box(65,56,f"x₁ = {a}",a)+box(65,134,f"x₂ = {b}",b)+box(234,56,f"h₁ = {h1}",h1)+box(234,134,f"h₂ = {h2}",h2)+box(406,95,f"ŷ = {h1+h2}",h1+h2)
            rows.append((drawing,t(f"المُدخل ({a}, {b}) ينشط الوحدتين بقيمتي ({h1}, {h2}). إشارة الإنذار {h1+h2}.",
                                   f"Input ({a}, {b}) produces hidden values ({h1}, {h2}). Alarm output {h1+h2}.")))
    elif slug == "training":
        weights=[2*(1-.5**i) for i in range(6)]
        train=[2*(w-2)**2/3 for w in weights]
        valid=[(w-1)**2/4 for w in weights]
        def point(i,value):
            return 62+70*i,147-44*value
        for i,w in enumerate(weights):
            drawing=line(62,151,62,20)+line(62,147,439,147)+label(40,152,"0")+label(40,33,"2.67")
            for values,color in ((train,GOLD),(valid,GREEN)):
                points=[point(j,values[j]) for j in range(i+1)]
                drawing+=chain(points,color,2.5)+dot(*points[-1],color)
            drawing+="".join(label(62+70*j,177,str(j)) for j in range(6))
            rows.append((drawing,t(f"الخطوة {i} والوزن {w:g}. خسارة التدريب بالذهبي {train[i]:.4f} وخسارة التحقّق بالأخضر {valid[i]:.4f}.",
                                   f"Step {i}, weight {w:g}. Training loss in gold {train[i]:.4f}, validation loss in green {valid[i]:.4f}.")))
    else:
        raise ValueError(f"Unknown neural network experiment {slug}")
    return rows


def svg(drawing):
    return f'<svg viewBox="0 0 480 195" direction="ltr" aria-hidden="true">{drawing}</svg>'


def player(rows, lang):
    ar = lang == "ar"
    count = len(rows)
    slides = "".join(f'<div class="nn-frame"{"" if i == 0 else " hidden"}>{svg(drawing)}'
                     f'<p>{escape(note)}</p></div>' for i,(drawing,note) in enumerate(rows))
    return f'''<figure class="nn-player" data-player><figcaption>{'تتبّع التجربة خطوة بخطوة' if ar else 'Trace the experiment step by step'}</figcaption>
      {slides}<div class="nn-player__controls" hidden>
      <button type="button" data-step="-1">{'السابق' if ar else 'Previous'}</button>
      <button type="button" data-play data-stop="{'إيقاف' if ar else 'Pause'}">{'تشغيل الحركة' if ar else 'Play animation'}</button>
      <button type="button" data-step="1">{'التالي' if ar else 'Next'}</button>
      <output aria-live="polite" dir="ltr">1 / {count}</output></div></figure>'''


def trace_frames(stages, lang):
    rows = []
    for i, (left, middle, right, ar, en) in enumerate(stages):
        drawing = line(74,94,408,94,GRID,2)
        for x, value in zip((79,240,401),(left,middle,right)):
            drawing += f'<rect x="{x-65}" y="66" width="130" height="56" rx="6" fill="#201d17" stroke="{GOLD}"/>'
            drawing += label(x,101,value,IVORY)
        for j in range(len(stages)):
            drawing += dot(240 + (j-(len(stages)-1)/2)*19,153,GREEN if i==j else GRID,4)
        rows.append((drawing, ar if lang=="ar" else en))
    return rows
