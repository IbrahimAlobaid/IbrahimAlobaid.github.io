(() => {
  const M = ContextModel, A = M.alphabet, t = uiText;
  const $ = id => document.getElementById(id);
  const val = id => $(id).value, num = id => Number(val(id));
  const checkpoints = () => Object.keys(ContextData.runs[3]).map(Number);
  const words = ["mila","milo","lina","lena"];
  const txt = (x,y,s,cls="axis-label") => Art.label(x,y,s,'class="'+cls+'"');
  const line = (x,y,u,v,cls="axis") => Art.line(x,y,u,v,'class="'+cls+'"');
  const opt = (v,s,initial) => '<option value="'+v+'"'+(String(v)===String(initial)?" selected":"")+'>'+s+'</option>';
  function select(id,label,items,initial) {
    return '<label class="select-row">'+label+'<select id="'+id+'">'+items.map(item=>{
      const [v,s]=Array.isArray(item)?item:[item,item]; return opt(v,s,initial);
    }).join("")+'</select></label>';
  }
  function field(id,label,value,max=24) {
    return '<label class="bg-field">'+label+'<input dir="ltr" id="'+id+'" maxlength="'+max+'" value="'+value+'" autocomplete="off" spellcheck="false"></label>';
  }
  const button = (id,title) => '<button class="lab-button" type="button" id="'+id+'">'+title+'</button>';
  const contextSize = (initial=3) => select("width",t("طول النافذة","Context length"),[1,3],initial);
  const snapshot = (initial=3000) => select("step",t("تحديثات التدريب","Training updates"),checkpoints(),initial);
  const decimal = (x,n=3) => Number(x.toFixed(n)).toString();
  const metrics = rows => '<div class="metrics">'+rows.map(([label,value])=>'<div><span>'+label+'</span><bdi dir="ltr">'+value+'</bdi></div>').join("")+'</div>';
  function show(plot,rows,message="") {
    $("ctx-plot").innerHTML=plot;
    $("ctx-results").innerHTML=metrics(rows)+(message?'<p class="lab-note">'+message+'</p>':"");
  }
  function mount(intro,controls,refresh,actions={}) {
    $("lab").innerHTML='<p class="lab-intro">'+intro+'</p><div class="controls bg-controls">'+controls+'</div><div id="ctx-plot" class="bg-chart"></div><div id="ctx-results" aria-live="polite"></div>';
    $("lab").addEventListener("input",e=>refresh(e.target.id));
    Object.entries(actions).forEach(([id,action])=>$(id).addEventListener("click",()=>{action();refresh();}));
    refresh();
  }
  function tiles(ctx,target) {
    const w=402, step=48, start=(w-(ctx.length+1)*step-33)/2, y=42;
    let d="";
    [...ctx,target].forEach((c,i)=>{
      const final=i===ctx.length, x=start+i*step+(final?33:0);
      if(final) d+=Art.path("M"+(x-32)+" 65h23m-6 -5 6 5 -6 5",'class="ink"');
      d+='<rect x="'+x+'" y="'+y+'" width="40" height="46" rx="6" class="'+(final?"ctx-target":"ctx-token")+'"/>';
      d+=txt(x+20,y+31,c,final?"ctx-letter target":"ctx-letter");
    });
    d+=txt(start+(ctx.length-1)*step/2+20,112,t("السياق","Context"),"layer-label");
    d+=txt(start+ctx.length*step+53,112,t("الهدف","Target"),"layer-label");
    return Art.svg(w,130,d);
  }
  function bars(items) {
    const peak=Math.max(...items.map(p=>p[1]),.000001);
    const rows=items.map(([label,p])=>'<div class="ctx-bar"><bdi>'+label+'</bdi><span><i style="width:'+100*p/peak+'%"></i></span><output>'+decimal(100*p,1)+'%</output></div>');
    return '<div class="ctx-bars" dir="ltr">'+rows.join("")+'</div>';
  }
  function curves(series) {
    const points=series.flatMap(s=>s.points), xs=points.map(a=>a[0]), ys=points.map(a=>a[1]);
    const xmax=Math.max(1,xs.reduce((a,b)=>Math.max(a,b),0));
    let low=ys.reduce((a,b)=>Math.min(a,b),Infinity), high=ys.reduce((a,b)=>Math.max(a,b),-Infinity);
    if(high-low<.2){const mid=(high+low)/2;low=mid-.1;high=mid+.1;}
    const X=x=>53+323*x/xmax, Y=y=>115-(y-low)/(high-low)*86;
    let d=line(52,20,52,116)+line(52,116,381,116);
    d+=txt(23,33,decimal(high,2))+txt(23,116,decimal(low,2))+txt(54,137,"0")+txt(364,137,xmax);
    for(const [i,s] of series.entries()) {
      const coords=s.points.map(([x,y])=>[X(x),Y(y)]), last=coords.at(-1);
      d+=Art.path(coords.map(([x,y],j)=>(j?"L":"M")+x+" "+y).join(" "),'class="ctx-curve curve-'+i+'"');
      d+=Art.circle(last[0],last[1],3,'class="ctx-dot dot-'+i+'"');
    }
    return Art.svg(402,145,d)+'<div class="ctx-legend">'+series.map((s,i)=>'<span class="curve-key key-'+i+'">'+s.name+'</span>').join("")+'</div>';
  }
  function memory() {
    let random=M.rng(7), sampled=null;
    function refresh(changed) {
      if(changed){random=M.rng(7);sampled=null;}
      const list=val("names").toLowerCase().trim().split(/\s+/), prefix=val("prefix").toLowerCase(),k=num("width");
      if(!list.every(w=>/^[a-z]{1,24}$/.test(w))||!/^[a-z]*$/.test(prefix)){
        $("sample-count").disabled=true;
        show("",[],t("اكتب أسماء بحروف لاتينية وافصل بينها بمسافة.","Use Latin letters and separate the names with spaces."));return;
      }
      const ctx=(".".repeat(k)+prefix).slice(-k), counts=Array(27).fill(0);
      list.forEach(w=>M.windows(w,k).forEach(([s,c])=>{if(s===ctx)counts[M.id(c)]++;}));
      const total=counts.reduce((a,b)=>a+b), seen=[...A].map((c,j)=>[c,counts[j]]).filter(pair=>pair[1]);
      $("sample-count").disabled=!total;
      $("sample-count").onclick=()=>{sampled=A[M.draw(counts.map(n=>n/total),random())];refresh();};
      show(total?bars(seen.map(([c,n])=>[c,n/total])):"",[[t("السياق المحسوب","Context"),ctx],[t("المشاهدات","Observations"),total],[t("عدّ كل هدف","Target counts"),seen.map(([c,n])=>c+" × "+n).join(" · ")||"—"],[t("آخر حرف مسحوب","Last draw"),sampled??"—"]],
        total?"":t("لم يظهر هذا السياق في الأسماء المدخلة. لا يوجد صف يمكن تطبيعه هنا.","This context never occurred in your names, so there is no observed row to normalize."));
    }
    mount(t("غيّر mi إلى li أو أضف اسمًا. يحتسب الرسم التكرارات من النص الذي تكتبه.","Change mi to li or add a name. The chart counts occurrences in the text you enter."),
      field("names",t("أسماء التدريب","Training names"),words.join(" "),260)+field("prefix",t("البادئة","Prefix"),"mi")+select("width",t("عدد حروف السياق","Context length"),[1,2,3],1)+button("sample-count",t("اسحب من الصف","Sample this row")),refresh);
  }
  function windowLab() {
    let at=0;
    function refresh(changed) {
      if(changed)at=0;
      const word=val("name").toLowerCase(), ok=/^[a-z]{1,24}$/.test(word);
      $("prev").disabled=!ok||at===0; $("next").disabled=!ok||at>=word.length;
      if(!ok){show("",[],t("أدخل اسمًا من حرف لاتيني واحد على الأقل.","Enter a name with at least one Latin letter."));return;}
      const [ctx,y]=M.windows(word,num("width"))[at];
      show(tiles(ctx,y),[[t("المثال","Example"),(at+1)+" / "+(word.length+1)],["X","["+[...ctx].map(M.id).join(", ")+"]"],["Y",M.id(y)]]);
    }
    mount(t("توقّع الهدف قبل الضغط على الخطوة التالية. تظهر الفهارس أسفل الرسم.","Predict the target before stepping forward. The indices appear below the diagram."),
      field("name",t("الاسم","Name"),"emma")+select("width",t("عرض النافذة","Window width"),[1,2,3,4],3)+button("prev",t("السابق","Previous"))+button("next",t("التالي","Next")),refresh,{prev:()=>at--,next:()=>at++});
  }
  function embedding() {
    const all=checkpoints().flatMap(s=>ContextData.runs[3][s].p.C.flat());
    const bound=Math.ceil(Math.max(...all.map(Math.abs)));
    function refresh() {
      const C=ContextData.runs[3][val("step")].p.C, a=M.id(val("a")), b=M.id(val("b"));
      const X=v=>178+v*135/bound, Y=v=>146-v*122/bound;
      let d=line(21,146,334,146)+line(178,13,178,281)+txt(329,163,"x")+txt(191,18,"y");
      d+=line(X(C[a][0]),Y(C[a][1]),X(C[b][0]),Y(C[b][1]),"ink faint");
      C.forEach(([x,y],i)=>{const selected=i===a||i===b;d+=Art.circle(X(x),Y(y),selected?5:2.4,'class="'+(selected?"point":"ctx-muted-dot")+'"')+txt(X(x)+7,Y(y)-5,A[i],selected?"ctx-emphasis":"axis-label");});
      const distance=Math.hypot(C[a][0]-C[b][0],C[a][1]-C[b][1]);
      show(Art.svg(356,292,d),[[A[a],C[a].map(v=>decimal(v,2)).join(", ")],[A[b],C[b].map(v=>decimal(v,2)).join(", ")],[t("المسافة","Distance"),decimal(distance)]]);
    }
    mount(t("اختر حرفين ثم بدّل مرحلة التدريب. تدريج المحاور ثابت بين المراحل.","Select two letters and switch training checkpoints. The axis scale stays fixed."),
      select("a",t("الحرف الأول","First character"),[...A],"a")+select("b",t("الحرف الثاني","Second character"),[...A],"e")+snapshot(),refresh);
  }
  function hidden() {
    function refresh() {
      const k=num("width"),d=num("dim"),h=num("units"),b=num("batch"),v=k*d;
      const shapes=[["C[X]",[b,k,d]],["flat",[b,v]],["tanh",[b,h]],["logits",[b,27]]];
      const diagram='<div class="ctx-shapes" dir="ltr">'+shapes.map(([name,shape])=>'<div><strong>'+name+'</strong><bdi>'+shape.join(" × ")+'</bdi></div>').join('<span>→</span>')+'</div>';
      show(diagram,[["C",27*d],["W₁ + b₁",v*h+h],["W₂ + b₂",h*27+27],[t("كل المعاملات","Total parameters"),27*d+v*h+h+h*27+27]]);
    }
    mount(t("عدّل بُعدًا واحدًا في كل مرة. يقرأ الرسم مسار دفعة من اليسار إلى اليمين.","Change one dimension at a time. Follow the batch from left to right."),
      select("width",t("طول النافذة","Window length"),[1,2,3,4],3)+select("dim",t("بُعد التضمين","Embedding dimension"),[2,4,10],2)+select("units",t("العصبونات المخفية","Hidden units"),[4,32,100,200],32)+select("batch",t("حجم الدفعة","Batch size"),[1,8,32,64],32),refresh);
  }
  function objective() {
    function refresh() {
      const z=[2,num("b-score"),0].map(n=>n+num("shift")), y=num("target"),p=M.probabilities(z);
      const exp=z.map(Math.exp), direct=exp[y]/exp.reduce((a,b)=>a+b);
      show(bars(p.map((v,i)=>["abc"[i],v])),[[t("الدرجات","Scores"),z.join(", ")],[t("الاحتمال المباشر","Direct probability"),Number.isFinite(direct)?decimal(direct):"NaN"],[t("الاحتمال المستقر","Stable probability"),decimal(p[y])],["−ln p",decimal(M.nll(z,y))]]);
    }
    mount(t("هذه تجربة مصغّرة بثلاث نتائج. حرّك درجة b ثم غيّر الإزاحة المشتركة.","This small example has three outcomes. Move the b score, then change the common offset."),
      select("b-score",t("درجة b","Score for b"),[-4,-1,0,1,2,5],1)+select("target",t("الهدف","Target"),[[0,"a"],[1,"b"],[2,"c"]],1)+select("shift",t("الإزاحة","Common offset"),[0,100,1000],0),refresh);
  }
  function updates() {
    const data=words.flatMap(w=>M.windows(w,3)).map(([s,y])=>[[...s].map(M.id),M.id(y)]);
    let p,random,iteration,history;
    const loss=()=>data.reduce((s,[ctx,y])=>s+M.nll(M.forward(p,ctx).z,y),0)/data.length;
    function reset() {
      p=JSON.parse(JSON.stringify(ContextData.runs[3][0].p));random=M.rng(73);iteration=0;history=[[0,loss()]];
    }
    function train(n) {
      for(let step=0;step<n;step++){
        const batch=val("batch")==="all"?data:Array.from({length:num("batch")},()=>data[Math.floor(random()*data.length)]);
        M.update(p,batch,num("rate"));iteration++;
        if(step===n-1||iteration%5===0)history.push([iteration,loss()]);
      }
      if(history.length>500)history=history.filter((_,i)=>i%2===0||i===history.length-1);
    }
    reset();
    function refresh(){show(curves([{name:t("خسارة الأسماء الأربعة","Loss across all four names"),points:history}]),[[t("التحديثات","Updates"),iteration],[t("متوسط الخسارة","Mean loss"),decimal(history.at(-1)[1],4)],[t("الانتقالات","Transitions"),data.length]]);}
    mount(t("تُحدَّث الأوزان في متصفحك. أعد الضبط لمقارنة إعدادين من نفس التهيئة.","Weights update in your browser. Reset to compare settings from the same initialization."),
      select("rate",t("معدل التعلّم","Learning rate"),[.01,.15,.8,3],.15)+select("batch",t("حجم الدفعة","Batch size"),[1,4,["all",t("الكل · ٢٠","All 20")]],"all")+button("one",t("خطوة","One step"))+button("fifty",t("٥٠ خطوة","50 steps"))+button("reset",t("إعادة الضبط","Reset")),refresh,{one:()=>train(1),fifty:()=>train(50),reset});
  }
  function validation() {
    let revealed=false;
    const labels=[t("التدريب","Training"),t("التحقّق","Validation"),t("العدّ على التحقّق","Validation baseline")];
    function refresh(changed) {
      if(changed)revealed=false;
      const run=ContextData.runs[val("width")], s=num("step"), n=run[s].nll;
      const chart=labels.map((name,i)=>({name,points:checkpoints().filter(j=>j<=s).map(j=>[j,i===2?ContextData.baseline[1]:run[j].nll[i]])}));
      $("reveal").disabled=revealed;
      show(curves(chart),[[labels[0],decimal(n[0],4)],[labels[1],decimal(n[1],4)],[labels[2],decimal(ContextData.baseline[1],4)],[t("الاختبار","Test"),revealed?decimal(n[2],4):"—"]]);
    }
    mount(t("القيم قياسات محفوظة لتدريب فعلي على ملف الأسماء. اختر بحسب التحقّق ثم اكشف الاختبار.","These checkpoints come from actual runs on the names file. Select using validation, then reveal the test score."),
      contextSize()+snapshot()+button("reveal",t("اكشف الاختبار","Reveal test score")),refresh,{reveal:()=>{revealed=true;}});
  }
  function generate() {
    let word,random,draws,done,stop,last;
    function reset(){word=val("prefix").toLowerCase();random=M.rng(num("seed"));draws=0;done=false;stop=false;last="";}
    const context=()=>(".".repeat(num("width"))+word).slice(-num("width"));
    const distribution=()=>M.probabilities(M.forward(ContextData.runs[val("width")][3000].p,[...context()].map(M.id)).z,num("temp"));
    function draw() {
      const before=context(),c=A[M.draw(distribution(),random())];
      last=before+" → "+c;draws++;
      if(c==="."){done=true;stop=true;}else word+=c;
      if(draws===24)done=true;
    }
    function refresh(changed) {
      if(changed||word===undefined)reset();
      const valid=/^[a-z]*$/.test(word);
      $("draw").disabled=$("finish").disabled=!valid||done;
      if(!valid){show("",[],t("استعمل حروفًا لاتينية أو اترك البادئة فارغة.","Use Latin letters or leave the prefix empty."));return;}
      const chart=done?"":bars(distribution().map((p,i)=>[A[i],p]).sort((a,b)=>b[1]-a[1]).slice(0,5));
      show(chart,[[t("الاسم","Name"),word||"—"],[t("السياق","Context"),context()],[t("آخر سحبة","Last draw"),last||"—"],[t("السحبات","Draws"),draws]],
        done?(stop?t("سُحبت النقطة واكتمل الاسم.","The boundary was drawn and the name is complete."):t("توقّف عند حد ٢٤ حرفًا مضافًا.","Stopped at the limit of 24 added letters.")):t("الأعمدة لأكثر خمسة أحرف احتمالًا في السحبة القادمة.","The bars show the five most likely outcomes of the next draw."));
    }
    mount(t("اترك البادئة فارغة للبدء من النقاط. استعمل الأوزان بعد ٣٠٠٠ تحديث.","Leave the prefix empty to start from boundaries. The model uses its weights after 3,000 updates."),
      field("prefix",t("البادئة","Prefix"),"mi")+contextSize()+select("seed",t("البذرة","Seed"),[7,42,73,101],7)+select("temp",t("درجة الحرارة","Temperature"),[.5,1,1.5,2],1)+button("draw",t("اسحب حرفًا","Draw a letter"))+button("finish",t("أكمل الاسم","Finish name"))+button("replay",t("إعادة التجربة","Replay")),refresh,{draw,finish:()=>{while(!done)draw();},replay:reset});
  }
  if($("context-hero")) {
    const frames=M.windows("emma",3);let pos=0;
    function advance(){const [ctx,y]=frames[pos];$("context-hero").innerHTML=tiles(ctx,y);$("ctx-status").textContent=(pos+1)+" / 5   ·   "+ctx+" → "+y;}
    advance();$("ctx-next").addEventListener("click",()=>{pos=(pos+1)%frames.length;advance();});
  } else {
    ({memory,window:windowLab,embedding,hidden,objective,updates,validation,generate})[$("lab").dataset.context]();
  }
})();
