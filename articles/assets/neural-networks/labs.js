document.querySelectorAll("[data-lab]").forEach(host => {
  const symbols=Object.fromEntries(Array.from(host.querySelector("template").content.children,
    item=>[item.dataset.symbol,item.innerHTML]));
  const {svg,path,circle,line,label,curve}=Art, V=Engine.Value;
  const fmt=(v,places=3)=>Number(v.toFixed(places)).toString();
  const num=v=>`<bdi class="number">${v}</bdi>`;
  const metrics=(items)=>`<div class="metrics">${items.map(([name,val])=>`<div><span>${name}</span>${num(val)}</div>`).join("")}</div>`;
  const range=(id,name,min,max,step,val)=>`<label class="range"><span>${name} <output for="${id}"></output></span><input id="${id}" type="range" dir="ltr" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
  const button=(id,name)=>`<button type="button" class="lab-button" id="${id}">${name}</button>`;
  const get=id=>host.querySelector("#"+id);
  const value=id=>Number(get(id).value);
  const act=(id,fn)=>get(id).addEventListener("click",fn);
  function mount(hint,controls,draw) {
    host.innerHTML=`<p class="lab-intro">${hint}</p><div class="plot"></div><div class="controls">${controls}</div><div class="readings" aria-live="polite" aria-atomic="true"></div>`;
    function refresh() {
      host.querySelectorAll("output[for]").forEach(out=>out.value=get(out.htmlFor.value).value);
      const [plot,result]=draw();
      host.querySelector(".plot").innerHTML=plot;
      host.querySelector(".readings").innerHTML=result;
    }
    host.addEventListener("input",refresh);
    refresh();
    return refresh;
  }
  const gridLine='class="plot-grid"', ink='class="ink"', alt='class="ink other"';
  function chart({xmin,xmax,ymin,ymax,series,marks=[],xl="x",yl="y",xticks=[],yticks=[]}) {
    const W=560,H=232,left=54,right=522,top=26,bottom=201;
    const X=x=>left+(x-xmin)/(xmax-xmin)*(right-left);
    const Y=y=>bottom-(y-ymin)/(ymax-ymin)*(bottom-top);
    const axisY=Y(Math.min(ymax,Math.max(ymin,0))),axisX=X(Math.min(xmax,Math.max(xmin,0)));
    let d='<defs><clipPath id="clip-'+host.dataset.lab+'"><rect x="54" y="26" width="468" height="175"/></clipPath></defs>';
    for(const x of xticks)d+=line(X(x),top,X(x),bottom,gridLine)+label(X(x),bottom+18,fmt(x,1),'class="axis-label"');
    for(const y of yticks)d+=line(left,Y(y),right,Y(y),gridLine)+label(left-22,Y(y)+4,fmt(y,1),'class="axis-label"');
    d+=line(left,axisY,right,axisY,'class="axis"')+line(axisX,top,axisX,bottom,'class="axis"');
    d+=label(right+17,axisY+4,xl,'class="axis-label"')+label(axisX,top-10,yl,'class="axis-label"');
    d+='<g clip-path="url(#clip-'+host.dataset.lab+')">';
    for(const [fn,style] of series)d+=path(curve(fn,xmin,xmax,X,Y),style);
    for(const [x,y,style] of marks)d+=circle(X(x),Y(y),5.3,style||'class="point"');
    return svg(W,H,d+'</g>');
  }
  function nearNode(x,y,symbol,detail,active=false) {
    return `<g class="graph-box ${active?"lit":""}"><rect x="${x-34}" y="${y-22}" width="68" height="44" rx="7"/>${label(x,y-2,symbol,'class="node-symbol"')}${label(x,y+14,detail,'class="node-detail"')}</g>`;
  }
  function arithmeticGraph(values,grads=null,step=0) {
    const final=grads!==null, pos=final?[[48,39],[48,114],[157,73],[157,154],[296,111],[296,36],[440,77]]:[[65,45],[65,130],[235,75],[235,155],[426,108]];
    const names=final?["a","b","e","c","d","f","L"]:["a","b","e","c","d"];
    const edges=final?[[0,2],[1,2],[2,4],[3,4],[4,6],[5,6]]:[[0,2],[1,2],[2,4],[3,4]];
    const levels=[3,3,2,2,1,1,0];
    let d="";
    for (const [i, j] of edges) {
      const [x, y] = pos[i], [u, v] = pos[j];
      const lit = final && step >= levels[i];
      const style = lit && step === levels[i] ? 'class="ink" data-trace pathLength="100"' : lit ? ink : 'class="edge"';
      d += line(u, v, x, y, style);
    }
    pos.forEach(([x,y],i)=>{
      const base=names[i]+" = "+fmt(values[i],2), known=final&&step>=levels[i];
      const grad = uiText("∂L", "grad"), input = uiText("مُدخل", "input");
      const meta=final?(known?grad+" "+fmt(grads[i]):grad+" ?"):[input,input,"a × b",input,"e + c"][i];
      d+=nearNode(x,y,base,meta,known);
    });
    return svg(500,190,d);
  }
  function slope() {
    const f=x=>3*x*x-4*x+5;
    mount(uiText("حرّك النقطة الذهبية بتغيير x، ثم صغّر الدفعة h. قارن ميل القاطع الأخضر بميل المماس المتقطّع.","Change x to move the gold point, then reduce the step h. Compare the slope of the green secant with the dashed tangent."),
      range("x",uiText("المُدخل x","Input x"),-2,3,.05,3)+
      `<label class="select-row">${uiText("الدفعة h","Step h")}<select id="h" dir="ltr"><option>0.5</option><option selected>0.1</option><option>0.01</option><option>0.001</option></select></label>`,()=>{
        const x=value("x"),h=value("h"),m=6*x-4,approx=(f(x+h)-f(x))/h;
        return [chart({xmin:-2.3,xmax:3.7,ymin:-2,ymax:32,xl:"x",yl:"f(x)",xticks:[-2,-1,0,1,2,3],yticks:[0,10,20,30],
          series:[[f,ink],[t=>f(x)+approx*(t-x),alt],[t=>f(x)+m*(t-x),'class="tangent"']],marks:[[x+h,f(x+h),'class="second-point"'],[x,f(x)]]}),
          metrics([[uiText("قيمة الدالة f(x)","Function value f(x)"),fmt(f(x))],[uiText("ميل القاطع","Secant slope"),fmt(approx,4)],[uiText("ميل المماس","Tangent slope"),fmt(m)]])];
      });
  }
  function graph() {
    mount(uiText("حرّك مقبضًا واحدًا واترك البقية ثابتة. ابحث عن أول عقدة تتغيّر في الرسم، ثم اقرأ تدرّج الناتج.","Move one slider and hold the others fixed. Find the first node that changes, then read the output gradient."),
      range("a",uiText("المُدخل a","Input a"),-5,5,.1,2)+range("b",uiText("المُدخل b","Input b"),-5,5,.1,-3)+range("c",uiText("المُدخل c","Input c"),-10,10,.1,10),()=>{
        const a=value("a"),b=value("b"),c=value("c"),e=a*b;
        return [arithmeticGraph([a,b,e,c,e+c]),metrics([[symbols.a,fmt(b)],[symbols.b,fmt(a)],[symbols.c,"1"]])];
      });
  }
  function backprop() {
    let step=0;
    const steps=[uiText("ابدأ من الناتج. تدرّج L بالنسبة إلى نفسه يساوي 1.","Start at the output. The derivative of L with respect to itself is 1."),uiText("تُعيد عملية الضرب إلى كل مُدخل تدرّج الخرج مضروبًا في قيمة المُدخل الآخر.","A multiplication passes the output gradient to each input, scaled by the other input's value."),uiText("من d يمرّ التدرّج −2 إلى e وc عبر الجمع.","Addition passes the gradient of −2 from d to both e and c."),uiText("من e نضرب −2 في −3 ليصل 6 إلى a، ونضرب −2 في 2 ليصل −4 إلى b.","From e, multiply −2 by −3 to send 6 to a. Multiply −2 by 2 to send −4 to b.")];
    const refresh=mount(uiText("اقرأ القيم الأمامية داخل العقد. اضغط خطوة الرجوع لتكشف التدرّجات بدءًا من الناتج.","Read the forward values inside the nodes. Take one backward step at a time to reveal the gradients, starting at the output."),
      button("next",uiText("خطوة الرجوع التالية","Next backward step"))+button("reset",uiText("من البداية","Reset")),()=>{
        const [a,b,c,f]=[2,-3,10,-2].map(n=>new V(n)),e=a.mul(b),d=e.add(c),out=d.mul(f);
        out.backward();
        const nodes=[a,b,e,c,d,f,out];
        get("next").disabled=step===3;
        return [arithmeticGraph(nodes.map(n=>n.data),nodes.map(n=>n.grad),step),`<p class="lab-note">${steps[step]}</p>`];
      });
    act("next",()=>{step++;refresh();});act("reset",()=>{step=0;refresh();});
  }
  function neuron() {
    mount(uiText("غيّر الانحياز أولًا، ثم حرّك المُدخل الثاني من الصفر. لاحظ متى يبدأ وزنه في التأثير على الخرج.","Change the bias first, then move the second input away from zero. Watch when its weight starts to affect the output."),
      range("x1",uiText("المُدخل x₁","Input x₁"),-3,3,.1,2)+range("x2",uiText("المُدخل x₂","Input x₂"),-3,3,.1,0)+range("w1",uiText("الوزن w₁","Weight w₁"),-4,4,.1,-3)+range("w2",uiText("الوزن w₂","Weight w₂"),-4,4,.1,1)+range("bias",uiText("الانحياز b","Bias b"),-8,8,.00001,6.88137),()=>{
        const [x1,x2,w1,w2,b]=["x1","x2","w1","w2","bias"].map(id=>new V(value(id)));
        const n=x1.mul(w1).add(x2.mul(w2)).add(b),o=n.tanh();o.backward();
        const extent=Math.max(4,Math.ceil(Math.abs(n.data))+1);
        return [chart({xmin:-extent,xmax:extent,ymin:-1.3,ymax:1.3,xl:"n",yl:"o",xticks:[-extent,0,extent],yticks:[-1,0,1],
          series:[[Math.tanh,ink]],marks:[[n.data,o.data]]}),
          metrics([[uiText("المجموع n","Weighted sum n"),fmt(n.data)],[uiText("الخرج o","Output o"),fmt(o.data,4)],[symbols.b,fmt(b.grad)],[symbols.w_1,fmt(w1.grad)],[symbols.w_2,fmt(w2.grad)],['<span dir="ltr">'+symbols.x_1+", "+symbols.x_2+"</span>",fmt(x1.grad)+" , "+fmt(x2.grad)]])];
      });
  }
  function autograd() {
    let stage=0;
    const refresh=mount(uiText("تتبّع المساهمات التي تعود إلى المُدخل في التعبير ","Follow the contributions back to the input in ")+symbols.shared+uiText(". غيّر المُدخل لتختبر القاعدة عند قيمة أخرى.",". Change the input to test the rule at another value."),
      range("shared",uiText("قيمة x","Value of x"),-4,4,.5,3)+button("acc",uiText("أضف المساهمة التالية","Add the next contribution"))+button("again",uiText("أعد التتبّع","Restart the trace")),()=>{
        const x=value("shared"),contributions=[1,x,x],total=contributions.slice(0,stage).reduce((a,b)=>a+b,0);
        const edges=["M92 103 Q248 233 422 103","M92 103 Q149 0 244 65","M92 103 Q158 125 244 65"];
        let d=path("M244 65 L422 103",'class="edge"');
        edges.forEach((p,j)=>d+=path(p,j===stage-1?'class="ink trace-back" data-trace pathLength="100"':j<stage?ink:'class="edge"'));
        d+=nearNode(92,103,"x",fmt(x),stage>0)+nearNode(244,65,"x × x",fmt(x*x))+nearNode(422,103,"y",fmt(x*x+x));
        get("acc").disabled=stage===3;
        const completed=stage===3?uiText("اكتمل الجمع. هذا هو تدرّج y بالنسبة إلى x.","All contributions have arrived. The total is the derivative of y with respect to x."):uiText("تتبّع كل استعمال للعدد نفسه.","Trace every use of the same value.");
        return [svg(520,207,d),metrics([[uiText("المساهمات الواصلة","Contributions received"),stage?contributions.slice(0,stage).map(n=>n<0?"("+n+")":n).join(" + "):"—"],[uiText("المجموع حتى الآن","Running total"),fmt(total)]])+`<p class="lab-note">${completed}</p>`];
      });
    act("acc",()=>{stage++;refresh();});act("again",()=>{stage=0;refresh();});
  }
  function operations() {
    mount(uiText("غيّر n وقارن ثلاث طرق مستقلة لحساب الميل. تعرض الدوائر القيم الوسيطة في الطريق المفكّك.","Vary n and compare three ways of computing the slope. The nodes show intermediate values along the expanded path."),
      range("op-n",uiText("المُدخل n","Input n"),-3,3,.01,.88),()=>{
        const n=value("op-n"),x=new V(n),e=x.mul(2).exp(),a=e.add(-1),b=e.add(1),out=a.mul(b.power(-1));
        out.backward();
        const direct=new V(n),t=direct.tanh();t.backward();
        const h=.00001,numeric=(Math.tanh(n+h)-Math.tanh(n-h))/(2*h);
        let d=path("M54 100H178L302 48L445 100 M178 100L302 153L445 100",'class="ink"');
        [[54,100,"n",n],[178,100,"exp(2n)",e.data],[302,48,"e − 1",a.data],[302,153,"e + 1",b.data],[445,100,"o",out.data]].forEach(([u,v,s,q])=>{d+=nearNode(u,v,s,fmt(q));});
        return [svg(500,202,d), metrics([[uiText("الميل · tanh","Slope · tanh"),fmt(direct.grad,7)],[uiText("الميل · التفكيك","Slope · expanded graph"),fmt(x.grad,7)],[uiText("الميل · فحص عددي","Slope · numerical check"),fmt(numeric,7)]])+`<p class="lab-note">${uiText("الخرج المباشر ","Direct output ")}${num(fmt(t.data,6))}${uiText(" والخرج المفكّك "," and expanded output ")}${num(fmt(out.data,6))}.</p>`];
      });
  }
  function layers() {
    mount(uiText("غيّر عدد عصبونات إحدى الطبقتين. عدّ أوزان الوصلات ثم أضف انحيازًا واحدًا لكل عصبون مخفي ولكل عصبون خرج.","Change the number of neurons in a hidden layer. Count the connection weights, then add one bias for each hidden neuron and each output neuron."),
      range("width1",uiText("عرض الطبقة الأولى","First hidden layer width"),1,6,1,4)+range("width2",uiText("عرض الطبقة الثانية","Second hidden layer width"),1,6,1,4),()=>{
        const a=value("width1"),b=value("width2"),first=4*a,second=(a+1)*b,last=b+1;
        return [Art.network([3,a,b,1],true),metrics([[uiText("الطبقة الأولى","First hidden layer"),first],[uiText("الطبقة الثانية","Second hidden layer"),second],[uiText("طبقة الخرج","Output layer"),last],[uiText("مجموع المعاملات","Total parameters"),first+second+last]])];
      });
  }
  function training() {
    let net=Engine.makeNetwork(), history=[], state, timer=null;
    function sample(){state=net.evaluate();history.push(state.loss.data);}
    sample();
    const refresh=mount(uiText("اختَر معدّل التعلّم، ونفّذ خطوة تدريب حقيقية على المعاملات الـ٤١. يعيد زر البداية الأوزان نفسها في كل مرة.","Choose a learning rate and train all 41 parameters. Reset restores the same starting weights each time."),
      `<label class="select-row">${uiText("معدّل التعلّم","Learning rate")}<select id="rate" dir="ltr"><option>0.001</option><option>0.01</option><option selected>0.05</option><option>0.2</option><option>1</option></select></label><label class="check-row"><input type="checkbox" id="clear-grad" checked> ${uiText("تصفير التدرّجات بين الخطوات","Clear gradients between steps")}</label>`+
      button("train-one",uiText("درّب خطوة","Train one step"))+button("train-ten",uiText("درّب ١٠ خطوات","Train 10 steps"))+button("restart",uiText("من البداية","Reset")),()=>{
        const end=history.length-1, limit=Math.max(10,end), peak=Math.max(1,Math.ceil(history.reduce((m,v)=>Math.max(m,v),0)));
        const X=x=>54+x/limit*468,Y=y=>201-y/peak*175;
        let d="";
        [0,peak/2,peak].forEach(t=>{d+=line(54,Y(t),522,Y(t),gridLine)+label(31,Y(t)+4,fmt(t,1),'class="axis-label"');});
        d+=line(54,26,54,201,'class="axis"')+label(54,223,"0",'class="axis-label"')+label(515,223,limit,'class="axis-label"')+label(68,16,"loss",'class="axis-label"');
        const stride=Math.max(1,Math.ceil(end/380)),points=[];
        for(let i=0;i<end;i+=stride)points.push([i,history[i]]);
        points.push([end,history[end]]);
        d+=path(points.map(([i,y],j)=>(j?"L":"M")+X(i)+" "+Y(y)).join(" "),ink)+circle(X(end),Y(state.loss.data),4.5,'class="point"');
        const rows=state.outputs.map((v,i)=>`<tr><td>${num("["+Engine.samples[i].join(", ")+"]")}</td><td>${num(Engine.targets[i])}</td><td>${num(fmt(v.data,4))}</td><td>${num(fmt((v.data-Engine.targets[i])**2,4))}</td></tr>`).join("");
        return [svg(560,232,d),metrics([[uiText("خطوات التدريب","Training steps"),end],[uiText("مجموع مربعات الخطأ","Sum of squared errors"),fmt(state.loss.data,6)]])+`<div class="table-wrap"><table><caption>${uiText("تنبّؤات الشبكة الحالية","Current network predictions")}</caption><thead><tr><th>${uiText("المُدخلات","Inputs")}</th><th>${uiText("الهدف","Target")}</th><th>${uiText("التنبّؤ","Prediction")}</th><th>${uiText("مربّع الخطأ","Squared error")}</th></tr></thead><tbody>${rows}</tbody></table></div>`];
      });
    function singleStep(){
      net.step(value("rate"),get("clear-grad").checked);
      sample();
      refresh();
    }
    function stopBatch(){
      clearInterval(timer);
      timer=null;
      get("train-one").disabled=false;
      get("train-ten").textContent=uiText("درّب ١٠ خطوات","Train 10 steps");
    }
    act("train-one",singleStep);
    act("train-ten",()=>{
      if(timer!==null){stopBatch();return;}
      let remaining=9;
      get("train-one").disabled=true;
      get("train-ten").textContent=uiText("أوقف التدريب","Stop training");
      singleStep();
      timer=setInterval(()=>{
        singleStep();
        if(--remaining===0)stopBatch();
      },180);
    });
    act("restart",()=>{stopBatch();net=Engine.makeNetwork();history=[];sample();refresh();});
  }
  const labs={slope,graph,backprop,neuron,autograd,operations,layers,training};
  labs[host.dataset.lab]();

  // Sweep one real input so the diagram and the numerical readings stay in sync.
  const sweeps = {
    slope: ["x", uiText("حرّك المماس", "Move the tangent")],
    graph: ["b", uiText("تتبّع أثر المُدخل b", "Trace input b")],
    neuron: ["bias", uiText("استكشف التشبّع", "Explore saturation")],
    operations: ["op-n", uiText("قارن الميول عبر المجال", "Compare slopes across the interval")],
    layers: ["width1", uiText("غيّر عرض الطبقة", "Vary the layer width")],
  };
  const sweep = sweeps[host.dataset.lab];
  if (!sweep) return;
  const input = get(sweep[0]);
  const play = document.createElement("button");
  play.type = "button";
  play.className = "lab-button";
  play.textContent = sweep[1];
  host.querySelector(".controls").appendChild(play);
  const readings = host.querySelector(".readings");
  let timer;
  function stop() {
    clearInterval(timer);
    timer = undefined;
    readings.removeAttribute("aria-busy");
    play.textContent = sweep[1];
  }
  host.addEventListener("input", event => { if (event.isTrusted) stop(); });
  play.addEventListener("click", () => {
    if (timer !== undefined) { stop(); return; }
    const start = Number(input.value);
    const min = Number(input.min), max = Number(input.max);
    const end = start < (min + max) / 2 ? max : min;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frames = reduced ? 1 : Math.min(50, Math.round(Math.abs(end - start) / Number(input.step)));
    let frame = 0;
    function advance() {
      frame++;
      input.value = start + (end - start) * frame / frames;
      input.dispatchEvent(new Event("input", {bubbles: true}));
      if (frame >= frames) stop();
    }
    play.textContent = uiText("أوقف الحركة", "Stop animation");
    readings.setAttribute("aria-busy", "true");
    if (reduced) advance();
    else timer = setInterval(advance, 2400 / frames);
  });
});
