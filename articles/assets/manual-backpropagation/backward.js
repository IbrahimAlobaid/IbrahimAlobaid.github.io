(() => {
  const t=uiText,$=id=>document.getElementById(id),page=document.getElementById("lab")?.dataset.backward;
  const fmt=(x,n=6)=>x===0?"0":Math.abs(x)<1e-4?x.toExponential(2):String(Number(x.toFixed(n)));
  const bd=x=>'<bdi dir="ltr">'+x+'</bdi>';
  const textAt=(x,y,text,cls="axis-label")=>Art.label(x,y,text,'class="'+cls+'"');
  function fork(active="L",small=false){
    const points={a:[45,55],b:[45,139],u:[159,130],q:[264,65],L:[369,65]};
    const edges=[["a","u"],["b","u"],["a","q"],["u","q"],["q","L"]];
    const gradPaths={L:[],q:[4],u:[3],a:[0,2],b:[1]};
    let d="";
    edges.forEach(([i,j],k)=>{
      const [x,y]=points[i],[xx,yy]=points[j],lit=gradPaths[active].includes(k);
      const dx=xx-x,dy=yy-y,mag=Math.hypot(dx,dy),ax=dx/mag,ay=dy/mag;
      const endX=x+22*ax,endY=y+22*ay,startX=xx-22*ax,startY=yy-22*ay;
      const style=lit?'class="ink"':'class="ink faint"';
      d+=Art.line(startX,startY,endX,endY,style);
      if(lit)d+=Art.path('M'+(endX+ax*8-ay*4)+' '+(endY+ay*8+ax*4)+'L'+endX+' '+endY+'L'+(endX+ax*8+ay*4)+' '+(endY+ay*8-ax*4),style);
    });
    for(const [node,[x,y]] of Object.entries(points)){
      d+=Art.circle(x,y,18,'class="'+(node===active?"bw-lit":"diagram-node")+'"')+textAt(x,y+5,node,"bw-node-text");
      if(!small && ["u","q","L"].includes(node))d+=textAt(x,y+39,{u:"a × b",q:"u + a",L:"q²"}[node],"thumb-math");
    }
    return Art.svg(414,183,d,t("مسارا المشتقة من الخسارة إلى a","The two derivative paths from the loss to a"));
  }
  if($("bw-hero")){
    const nodes=["L","q","u","a","b"],signals=[1,16,16,64,32];let i=0;
    function redraw(){$("bw-hero").innerHTML=fork(nodes[i]);$("bw-status").textContent="∂L/∂"+nodes[i]+" = "+signals[i];}
    redraw();$("bw-next").onclick=()=>{i=(i+1)%nodes.length;redraw();};
    return;
  }
  const M=BackwardModel,R=BackwardReference, keys=M.keys, value=id=>$(id).value;
  const select=(id,label,opts,initial)=>'<label class="select-row">'+label+'<select id="'+id+'">'+opts.map(item=>{
    const [v,s]=Array.isArray(item)?item:[item,item];return '<option value="'+v+'"'+(v==initial?' selected':'')+'>'+s+'</option>';
  }).join("")+'</select></label>';
  const btn=(id,label)=>'<button type="button" class="lab-button" id="'+id+'">'+label+'</button>';
  const configs={
    trace:["L","q","u","a","b"],
    loss:["logp","prob","recip","total","counts","shift","peak","logits","logitsFast"],
    linear:["W2","b2","h","u"],affine:["beta","gamma","norm","inv"],
    variance:["var","square","center","mu","z","zFast","zWrong"],
    lookup:["W1","b1","flat","emb","C","Coverwrite"],
    check:["W2","W1","C","b1"],train:keys
  };
  const choices=configs[page], defaultNode={loss:"logitsFast",lookup:"C",variance:"zFast",train:"W2",trace:"L"}[page]||choices[0];
  const alias={logitsFast:"logits",zFast:"z",zWrong:"z",Coverwrite:"C"};
  const friendly={
    logits:t("درجات · مفصّل","logits · expanded"),logitsFast:t("درجات · مختصر","logits · compact"),
    zFast:t("z · مختصر","z · compact"),zWrong:t("z · مقام مخالف","z · wrong backward divisor"),
    Coverwrite:t("C · آخر زيارة فقط","C · keep last visit")
  };
  const selectedBatch=()=>value("batch"), correction=()=>Number(value("correction"));
  const checkpoints=[0,1,5,20,40];
  let controls="";
  if(page==="trace"){
    controls=select("a","a",[-1,1,2],2)+select("b","b",[-1,2,3],3);
  }else{
    controls=select("batch",t("الدفعة","Batch"),["A","B"],"A")+select("correction",t("مقام التباين","Variance divisor"),[[1,"B − 1"],[0,"B"]],1);
  }
  if(page==="loss")controls+=select("average",t("قاعدة الرجوع","Backward rule"),[["mean",t("متوسط صحيح","Use batch mean")],["sum",t("جرّب نسيان المتوسط","Try omitting the mean")]],"mean");
  if(page==="check")controls+=select("delta","δ",[.1,.001,.00001,.00000001,1e-12],.00001);
  if(page==="train")controls+=select("rate","η",[.05,.25],.25)+select("step",t("التحديثات","Updates"),checkpoints,0)+btn("advance",t("التحديثات التالية","Next checkpoint"))+btn("reset",t("إعادة التدريب","Restart"))+select("quantity",t("قارن","Compare"),[["g",t("التدرّج","Gradient")],["p",t("المعامل","Parameter")]],"g");
  controls+=select("node",page==="trace"?t("العودة إلى","Trace back to"):t("المتغيّر","Tensor"),choices.map(k=>[k,friendly[k]||k]),defaultNode);
  if(page==="trace"||page==="loss"||page==="variance")controls+=btn("next-node",t("العقدة التالية","Next node"));
  const refLabel=t("مرجع PyTorch","PyTorch reference");
  $("lab").innerHTML='<p class="lab-intro">'+t("غيّر الإعداد واختر خانة. يحسب المتصفح الجانب اليدوي ويقارنه بمرجع PyTorch المحفوظ للإعداد نفسه.","Change a setting and select an entry. The browser computes the manual result and compares it with a saved PyTorch run for those settings.")+'</p><div class="controls bg-controls">'+controls+'</div><div id="bw-plot" class="bg-chart"></div><div id="bw-info"></div><div class="bw-practice">'+
    '<label class="bg-field">'+t("توقّعك للخانة المختارة","Your estimate for this entry")+'<input id="estimate" dir="ltr" inputmode="decimal" autocomplete="off"></label>'+btn("verify",t("تحقّق","Check estimate"))+'<span id="bw-feedback" role="status"></span></div>'+
    '<details id="bw-compare" open><summary>'+t("المقارنة مع PyTorch","Comparison with PyTorch")+'</summary><div id="bw-readings" aria-live="polite"></div></details>';
  let cell=0,lastSelection="",state;
  function shape(a){return Array.isArray(a)?[a.length,...shape(a[0])]:[];}
  function coords(i,dims){
    return dims.map((_,j)=>Math.floor(i/dims.slice(j+1).reduce((a,b)=>a*b,1))%dims[j]);
  }
  const maxDiff=(a,b)=>Math.max(...M.leaves(M.zip(a,b,(x,y)=>Math.abs(x-y))));
  const metrics=rows=>'<div class="metrics">'+rows.map(([label,v])=>'<div><span>'+label+'</span>'+bd(v)+'</div>').join("")+'</div>';
  const caption=text=>'<p class="bn-caption">'+text+'</p>';
  function at(a,index){return index.reduce((v,i)=>v[i],a);}
  function scalar(node){
    const a=Number(value("a")),b=Number(value("b")),u=a*b,q=u+a;
    const vals={L:q*q,q,u,a,b},dq=2*q;
    const deriv={L:1,q:dq,u:dq,a:dq+b*dq,b:a*dq};
    const rule={L:"∂L/∂L = 1",q:"2 × "+q,u:"∂L/∂q × 1",a:fmt(dq)+" + ("+b+") × "+fmt(dq),b:fmt(dq)+" × ("+a+")"};
    return {manual:deriv[node],ref:R.scalar[a+"/"+b][node],forward:vals[node],diagram:fork(node),
      note:bd("a = "+a+" · b = "+b+" · u = "+u+" · q = "+q+" · L = "+q*q),
      extra:[[t("قاعدة الرجوع لهذه العقدة","Reverse rule for this node"),rule[node]]]};
  }
  function traceTraining(X,y,c,name,rate,stop){
    let p=R.p,losses=[],g;
    for(let i=0;i<=stop;i++){
      const f=M.forward(p,X,y,c);g=M.backward(p,X,y,c,f);losses.push(f.loss);
      if(i<stop)p=M.update(p,g,rate);
    }
    const reference=R.cases[name+"/"+c].training[rate];
    return {p,g,losses,ref:reference[stop],reference};
  }
  function curve(losses,reference){
    const stop=losses.length-1;
    const top=Math.max(...losses,.1)*1.04, X=i=>42+306*i/Math.max(stop,1),Y=x=>112-87*x/top;
    let d=Art.line(42,17,42,113,'class="axis"')+Art.line(42,113,350,113,'class="axis"')+textAt(22,29,fmt(top,2))+textAt(23,116,"0")+textAt(42,135,"0");
    if(stop)d+=textAt(347,135,stop);
    d+=Art.path(losses.map((x,i)=>(i?"L":"M")+X(i)+" "+Y(x)).join(" "),'class="ink"');
    for(const n of checkpoints.filter(i=>i<=stop))d+=Art.circle(X(n),Y(reference[n].loss),4,'class="bw-ref-dot"');
    return Art.svg(390,142,d)+caption(t("الخط للمرور اليدوي، والنقاط لخسارة PyTorch عند التحديثات المحفوظة.","Line: manual training loss. Dots: PyTorch loss at saved updates."));
  }
  function numerical(p,X,y,c,key,index,step){
    const copy=structuredClone(p),parent=at(copy[key],index.slice(0,-1)),j=index.at(-1),original=parent[j];
    parent[j]=original+step;const high=M.forward(copy,X,y,c).loss;
    parent[j]=original-step;const low=M.forward(copy,X,y,c).loss;
    return {high,low,fd:(high-low)/(2*step)};
  }
  function experiment(node){
    const name=selectedBatch(),c=correction(),[X,y]=R.batches[name],p=R.p,key=alias[node]||node;
    const f=M.forward(p,X,y,c),g=M.backward(p,X,y,c,f);
    const ref=R.cases[name+"/"+c].g[key];
    const B=X.length;
    let manual=g[node],out=f[key]??p[key],diagram="",note="",extra=[];
    if(page==="loss" && key==="logits"){
      const [i,j]=coords(cell,shape(ref));
      extra=[["p["+i+","+j+"]",fmt(f.prob[i][j])],[t("الحرف المشاهَد","Observed target"),".abc"[y[i]]],["1[j = y]",Number(j===y[i])],["B",B]];
    }
    if(page==="linear"||page==="affine"){
      const [i,j]=coords(cell,shape(ref));
      let terms=[];
      if(node==="W2")terms=f.h.map((h,k)=>h[i]*g.logits[k][j]);
      if(node==="b2")terms=g.logits.map(row=>row[i]);
      if(node==="h")terms=g.logits[i].map((d,k)=>d*p.W2[j][k]);
      if(node==="beta")terms=g.u.map(row=>row[i]);
      if(node==="gamma")terms=g.u.map((row,k)=>row[i]*f.norm[k][i]);
      if(node==="inv")terms=g.norm.map((row,k)=>row[i]*f.center[k][i]);
      if(terms.length)note=t("المساهمات التي تُجمع لهذه الخانة","Contributions summed for this entry")+" "+bd(terms.map(x=>"("+fmt(x,5)+")").join(" + "));
      if(node==="u")extra=[["∂L/∂h",fmt(g.h[i][j])],["1 − h²",fmt(1-f.h[i][j]**2)]];
    }
    if(page==="variance" && node==="center"){
      const [i,j]=coords(cell,shape(ref));
      extra=[[t("فرع الضرب المباشر","Direct product path"),fmt(g.norm[i][j]*f.inv[j])],[t("فرع التباين","Variance path"),fmt(2*f.center[i][j]*g.square[i][j])]];
    }
    if(node==="zWrong"){
      const other=c?B:B-1,q=g.norm,N=f.norm;
      manual=q.map((row,i)=>row.map((v,j)=>f.inv[j]*(v-q.reduce((s,r)=>s+r[j],0)/B-N[i][j]*q.reduce((s,r,k)=>s+r[j]*N[k][j],0)/other)));
    }
    if(page==="loss"&&value("average")==="sum")manual=M.zip(manual,manual,x=>x*B);
    if(page==="train"){
      const stop=Number(value("step")),rate=Number(value("rate")),kind=value("quantity");
      const tr=traceTraining(X,y,c,name,rate,stop);
      $("advance").disabled=stop===40;$("reset").disabled=stop===0;
      return {manual:tr[kind][key],ref:tr.ref[kind][key],forward:tr.p[key],diagram:curve(tr.losses,tr.reference),extra:[
        [t("خسارة يدوية","Manual loss"),fmt(tr.losses.at(-1))],["PyTorch loss",fmt(tr.ref.loss)],
        [t("أكبر فرق في الأوزان","Largest parameter error"),fmt(Math.max(...keys.map(k=>maxDiff(tr.p[k],tr.ref.p[k]))))],
        [t("أكبر فرق في التدرّجات","Largest gradient error"),fmt(Math.max(...keys.map(k=>maxDiff(tr.g[k],tr.ref.g[k]))))]],note};
    }
    if(page==="check"){
      const idx=coords(cell,shape(p[key])),delta=Number(value("delta")),fd=numerical(p,X,y,c,key,idx,delta);
      extra=[["L(w + δ)",fd.high.toPrecision(15)],["L(w − δ)",fd.low.toPrecision(15)],["g_FD",fmt(fd.fd,9)],["|FD − PyTorch|",fmt(Math.abs(fd.fd-at(ref,idx)))]];
    }
    if(page==="lookup"&&key==="C"){
      const [id,j]=coords(cell,shape(p.C)), visits=[];
      X.forEach((row,i)=>row.forEach((token,k)=>{if(token===id)visits.push("["+i+","+k+"] "+fmt(g.emb[i][k][j],5));}));
      note=t("مساهمات المواضع","Position contributions")+" · "+(visits.length?bd(visits.join("  /  ")):t("لا زيارات","No visits"));
    }
    return {manual,ref,forward:out,extra,diagram,note};
  }
  function baseShape(node){
    if(page==="trace")return [];
    const key=alias[node]||node;
    return shape(R.cases[selectedBatch()+"/"+correction()].g[key]);
  }
  function render(){
    const node=value("node"),dims=baseShape(node);
    if(lastSelection!==node){
      cell=({logitsFast:1,logits:1,C:2,Coverwrite:2,W2:2,zFast:0}[node]??0);
      lastSelection=node;
    }
    const s=page==="trace"?scalar(node):experiment(node);
    const a=M.leaves(s.manual),b=M.leaves(s.ref),inputs=M.leaves(s.forward);
    state={manual:a[cell],ref:b[cell]};
    let plot=s.diagram||"";
    if(dims.length){
      const cols=dims.at(-1);
      plot+='<div class="bw-grid" dir="ltr" style="--bw-cols:'+cols+'">'+inputs.map((v,i)=>{
        const index=coords(i,dims).join(",");
        return '<button type="button" data-entry="'+i+'" aria-pressed="'+(i===cell)+'" aria-label="'+(alias[node]||node)+' ['+index+']"><small>['+index+']</small>'+fmt(v,4)+'</button>';
      }).join("")+'</div>'+caption(page==="train"&&value("quantity")==="p"?t("اختر وزنًا لفحص قيمته في مسارَي التدريب.","Select a parameter entry to compare both training runs."):t("الخانات تعرض قيم المرور الأمامي. اختر إحداثيًا لقراءة مشتقته.","Cells show forward values. Select a coordinate to inspect its gradient."));
    }
    $("bw-plot").innerHTML=plot;
    let info="";
    if(page!=="trace"){
      const [X,y]=R.batches[selectedBatch()];
      info='<div class="bw-context"><span>'+bd(X.map((row,i)=>row.map(k=>".abc"[k]).join("")+" → "+".abc"[y[i]]).join(" · "))+'</span><span>'+t("الأبعاد","Shape")+" "+bd(dims.join(" × "))+'</span></div>';
    }
    if(s.note)info+=caption(s.note);
    if(s.extra?.length)info+=metrics(s.extra);
    $("bw-info").innerHTML=info;
    const err=maxDiff(s.manual,s.ref),ok=a.every((x,i)=>Math.abs(x-b[i])<=1e-10+1e-8*Math.abs(b[i]));
    $("bw-readings").innerHTML=metrics([[t("الحساب اليدوي","Manual"),fmt(a[cell],9)],[refLabel,fmt(b[cell],9)],[t("الفارق في الخانة","Entry error"),fmt(Math.abs(a[cell]-b[cell]))],[t("أكبر فرق في الموتر","Max tensor error"),fmt(err)]])+caption(ok?t("متطابق ضمن التسامح العددي لكل الخانات.","All entries agree within numerical tolerance."):t("يوجد اختلاف يتجاوز التسامح العددي. افحص القاعدة المختارة.","The difference exceeds tolerance. Inspect the selected backward rule."));
    $("estimate").value="";$("bw-feedback").textContent="";
    if($("next-node"))$("next-node").textContent=node===choices.at(-1)?t("العودة إلى أول عقدة","Back to first node"):t("العقدة التالية","Next node");
  }
  $("lab").addEventListener("change",e=>{if(e.target.tagName==="SELECT")render();});
  $("bw-plot").addEventListener("click",e=>{
    const target=e.target.closest("[data-entry]");if(!target)return;
    cell=Number(target.dataset.entry);render();
    $("bw-plot").querySelector('[data-entry="'+cell+'"]').focus({preventScroll:true});
  });
  if($("next-node"))$("next-node").onclick=()=>{$("node").value=choices[(choices.indexOf(value("node"))+1)%choices.length];render();};
  if($("advance"))$("advance").onclick=()=>{$("step").value=checkpoints[checkpoints.indexOf(Number(value("step")))+1];render();};
  if($("reset"))$("reset").onclick=()=>{$("step").value="0";render();};
  function verify(){
    const raw=$("estimate").value.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace("٫",".").replace("−","-");
    const guess=Number(raw);
    if(!raw||!Number.isFinite(guess)){$("bw-feedback").textContent=t("أدخل عددًا أولًا.","Enter a number first.");return;}
    $("bw-compare").open=true;
    const difference=Math.abs(guess-state.ref);
    $("bw-feedback").textContent=(difference<=.001?t("صحيح ضمن 0.001.","Within 0.001."):t("راجع حسابك.","Check your calculation."))+"　|Δ| = "+fmt(difference);
  }
  $("verify").onclick=verify;$("estimate").addEventListener("keydown",e=>{if(e.key==="Enter")verify();});
  render();
})();
