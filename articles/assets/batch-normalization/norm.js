/* All lightweight experiments compute in the reader. The dashboard uses measured PyTorch runs. */
(() => {
  const t=uiText, $=id=>document.getElementById(id), v=id=>$(id).value, n=id=>Number(v(id));
  const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
  const variance=a=>{const m=mean(a);return mean(a.map(x=>(x-m)**2));};
  const fmt=(x,d=3)=>Math.abs(x)>0 && Math.abs(x)<.0001 ? x.toExponential(2) : String(Number(x.toFixed(d)));
  const eps=1e-5, histBins=16;
  function select(id,label,items,initial) {
    const options=items.map(item=>{
      const [value,text]=Array.isArray(item)?item:[item,item];
      return '<option value="'+value+'"'+(String(initial)===String(value)?' selected':'')+'>'+text+'</option>';
    });
    return '<label class="select-row">'+label+'<select id="'+id+'">'+options.join("")+'</select></label>';
  }
  function range(id,label,min,max,step,initial) {
    return '<label class="range"><span>'+label+' <output for="'+id+'" id="'+id+'-value">'+initial+'</output></span><input dir="ltr" type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+initial+'"></label>';
  }
  const btn=(id,label)=>'<button class="lab-button" type="button" id="'+id+'">'+label+'</button>';
  const bd=x=>'<bdi dir="ltr">'+x+'</bdi>';
  function mount(intro,controls,render,actions={}) {
    $("lab").innerHTML='<p class="lab-intro">'+intro+'</p><div class="controls bg-controls">'+controls+'</div><div id="norm-plot" class="bg-chart"></div><div id="norm-results" aria-live="polite"></div>';
    function refresh(){
      $("lab").querySelectorAll('input[type="range"]').forEach(el=>$(el.id+'-value').value=el.value);
      render();
    }
    $("lab").addEventListener("input",refresh);
    Object.entries(actions).forEach(([id,fn])=>$(id).addEventListener("click",()=>{fn();refresh();}));
    refresh();
  }
  function result(diagram,values,note="") {
    $("norm-plot").innerHTML=diagram;
    $("norm-results").innerHTML='<div class="metrics">'+values.map(([label,value])=>'<div><span dir="'+(/[\u0600-\u06ff]/.test(label)?"rtl":"ltr")+'">'+label+'</span>'+bd(value)+'</div>').join("")+'</div>'+(note?'<p class="lab-note">'+note+'</p>':'');
  }
  const txt=(x,y,text,cls="axis-label")=>Art.label(x,y,text,'class="'+cls+'"');
  const line=(x,y,u,v,cls="axis")=>Art.line(x,y,u,v,'class="'+cls+'"');
  function tanhPlot(z) {
    const X=x=>209+41*x,Y=y=>99-67*y;
    const h=Math.tanh(z), slope=1-h*h;
    let d="";
    for(let i=-4;i<=4;i++) d+=line(X(i),22,X(i),173,"plot-grid");
    for(const i of [-1,0,1])d+=line(38,Y(i),378,Y(i),"plot-grid")+txt(22,Y(i)+4,i);
    d+=line(37,Y(0),381,Y(0))+line(X(0),17,X(0),175);
    for(const i of [-4,-2,0,2,4])d+=txt(X(i),187,i);
    d+=txt(384,112,"z")+txt(223,17,"h");
    d+=Art.path(Art.curve(Math.tanh,-4.1,4.1,X,Y),'class="ink"');
    const radius=.7, lo=Math.max(-4.1,z-radius), hi=Math.min(4.1,z+radius);
    d+=line(X(lo),Y(h+slope*(lo-z)),X(hi),Y(h+slope*(hi-z)),"tangent");
    d+=Art.circle(X(z),Y(h),9,'class="orbit"')+Art.circle(X(z),Y(h),4,'class="point bn-marker"');
    return Art.svg(402,199,d,t("منحنى tanh مع المماس عند القيمة المختارة","Tanh and its tangent at the chosen preactivation"));
  }
  function frequencies(values,low,high) {
    const counts=Array(histBins).fill(0);
    for(const x of values)counts[Math.max(0, Math.min(histBins-1,Math.floor((x-low)*histBins/(high-low))))]++;
    return counts;
  }
  function histogram(counts,low,high,caption) {
    const max=Math.max(1,...counts), x=49,y=125, width=323,interval=width/counts.length;
    let d=line(x,23,x,y)+line(x,y,x+width,y);
    for(const fraction of [0,.5,1]){
      const value=Math.round(fraction*max), yy=y-value*93/max;
      d+=line(x,yy,x+width,yy,"plot-grid")+txt(26,yy+4,value);
    }
    counts.forEach((count,i)=>{
      const h=count*93/max;
      d+='<rect x="'+(x+i*interval+1)+'" y="'+(y-h)+'" width="'+(interval-2)+'" height="'+h+'" class="bg-bar"><title>'+count+'</title></rect>';
    });
    d+=txt(x,148,low)+txt(x+width/2,148,fmt((low+high)/2))+txt(x+width,148,high);
    return Art.svg(402,158,d,caption)+'<p class="bn-caption">'+caption+'</p>';
  }
  function bars(labels,ps,active) {
    return '<div class="ctx-bars" dir="ltr">'+ps.map((p,i)=>'<div class="ctx-bar '+(i===active?"bn-selected":"")+'">'+bd(labels[i])+'<span><i style="width:'+100*p+'%"></i></span><output>'+fmt(p*100,2)+'%</output></div>').join("")+'</div>';
  }
  function table(headers,rows){
    return '<div class="table-wrap"><table><thead><tr>'+headers.map(s=>'<th scope="col">'+s+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+bd(x)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
  }
  function start(){
    function render(){
      const s=n("scale"), target=n("target"),z=[s,0,-s,0], peak=Math.max(...z);
      const weights=z.map(a=>Math.exp(a-peak)),total=weights.reduce((a,b)=>a+b),ps=weights.map(x=>x/total);
      result(bars("abcd",ps,target),[[t("درجات الخرج","Output logits"),z.join(", ")],[t("احتمال الهدف","Target probability"),fmt(ps[target],6)],[t("الخسارة","Loss"),fmt(-Math.log(ps[target]))],[t("مرجع أربع فئات","Four-class reference"),fmt(Math.log(4))]]);
    }
    mount(t("تُقاس الأعمدة على مجال ثابت من صفر إلى ١٠٠٪. الحرف المميّز هو الهدف.","Bars use a fixed 0–100% scale. The highlighted letter is the target."),
      range("scale",t("مقياس المخرج","Output scale"),0,6,.25,0)+select("target",t("الهدف","Observed target"),[...("abcd")].map((c,i)=>[i,c]),2),render);
  }
  function saturation(){
    function render(){
      const w=n("weight"),h=Math.tanh(w),slope=1-h*h,g=n("upstream");
      result(tanhPlot(w),[["z = w × 1",fmt(w)],["h",fmt(h,5)],["1 − h²",fmt(slope,5)],["∂L/∂w",fmt(g*slope,5)]]);
    }
    mount(t("الدخل يساوي 1 والانحياز صفر. تتبع النقطة الذهبية والمماس المتقطع.","The input is 1 and the bias is zero. Follow the gold point and the dashed tangent."),
      range("weight",t("الوزن","Weight"),-4,4,.1,1)+select("upstream",t("التدرّج الوارد","Incoming gradient"),[-2,-1,1,2],2),render);
  }
  function sampleSums(fan,seed){
    let state=seed>>>0,spare=null;
    const uniform=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return (state+.5)/4294967296;};
    function normal(){
      if(spare!==null){const value=spare;spare=null;return value;}
      const r=Math.sqrt(-2*Math.log(uniform())),theta=2*Math.PI*uniform();
      spare=r*Math.sin(theta);return r*Math.cos(theta);
    }
    // Each observation is an independent draw of inputs and weights for a neuron.
    return Array.from({length:512},()=>{
      let sum=0;for(let i=0;i<fan;i++)sum+=normal()*normal();return sum;
    });
  }
  function fanIn(){
    let cacheKey,base;
    function render(){
      const fan=n("fan"),gain=n("gain"),seed=n("seed"),key=fan+"/"+seed;
      if(key!==cacheKey){base=sampleSums(fan,seed);cacheKey=key;}
      const weightStd=v("rule")==="scaled"?gain/Math.sqrt(fan):gain;
      const z=base.map(x=>x*weightStd),h=z.map(Math.tanh);
      result(histogram(frequencies(h,-1,1),-1,1,t("توزيع تنشيطات tanh · ٥١٢ مشاهدة","Tanh activation counts · 512 observations")),
        [["std(W)",fmt(weightStd)],[t("المتوقّع قبل tanh","Predicted preactivation SD"),fmt(weightStd*Math.sqrt(fan))],[t("المقاس قبل tanh","Measured preactivation SD"),fmt(Math.sqrt(variance(z)))],[t("نسبة التشبّع","Saturation"),fmt(100*h.filter(a=>Math.abs(a)>.97).length/h.length,1)+"%"]]);
    }
    mount(t("نولّد أزواجًا مستقلة من المدخلات والأوزان الطبيعية. تبقى السحبات ثابتة عند تبديل قاعدة المقياس أو الكسب.","Each observation draws independent normal inputs and weights. Changing scale or gain reuses the same draws."),
      select("fan",t("عدد المداخل","Fan-in"),[4,16,64,128],16)+select("rule",t("مقياس الأوزان","Weight scale"),[["raw","g"],["scaled","g / √n"]],"scaled")+select("gain",t("الكسب","Gain"),[[.5,"0.5"],[1,"1"],[Math.sqrt(2),"√2"],[5/3,"5/3"],[3,"3"]],1)+select("seed",t("البذرة","Seed"),[7,42,73],7),render);
  }
  function diagnose(){
    function render(){
      const checkpoint=NormRuns[v("model")][v("step")], layer=checkpoint.layers[n("layer")], act=v("signal")==="activation", r=act?1:.01;
      const caption=act?t("عدد التنشيطات في كل خانة · h","Activation counts per bin · h"):t("عدد التدرّجات في كل خانة · ∂L/∂z","Gradient counts per bin · ∂L/∂z");
      result(histogram(act?layer.activation:layer.gradient,-r,r,caption),
        [[t("خسارة الدفعة","Batch loss"),fmt(checkpoint.batchLoss,4)],[t("خسارة التحقّق","Validation loss"),fmt(checkpoint.devLoss,4)],[t("التشبّع","Saturation"),fmt(100*layer.sat,1)+"%"],["std(h)",fmt(layer.hStd,4)],["std(∂L/∂z)",fmt(layer.dzStd,6)],["std(ΔW) / std(W)",fmt(layer.ratio,6)]],
        act?t("التشبّع محسوب من القيم الأصلية عند |h| > 0.97.","Saturation is measured on the original values at |h| > 0.97."):t("تحتوي الخانتان الطرفيتان أيضًا على القيم خارج المجال المعروض.","The outer bins also include values outside the displayed interval."));
    }
    mount(t("قياسات من ثلاثة تشغيلات على دفعات الأسماء نفسها. اختر توقيتًا وطبقة وإشارة للمقارنة.","Measured runs use the same minibatches of names. Choose a checkpoint, layer and signal to compare."),
      select("model",t("التهيئة","Configuration"),[["raw",t("خام","Raw")],["scaled",t("مضبوط","Scaled")],["bn",t("مضبوط + تطبيع","Scaled + BatchNorm")]],"raw")+select("step",t("التحديثات المكتملة","Completed updates"),[0,25,100,400,800],0)+select("layer",t("الطبقة","Hidden layer"),[[0,"1"],[1,"2"]],1)+select("signal",t("المخطط","Histogram"),[["activation",t("التنشيطات","Activations")],["gradient",t("التدرّجات","Gradients")]],"activation"),render);
  }
  function normalize(){
    let stage=0;
    const stages=[t("قيم العمود","Column values"),t("طرح المتوسط","Subtract the mean"),t("تربيع الفروق","Square the differences"),t("القسمة على الانحراف","Divide by the adjusted SD")];
    function traceColumn(raw, transformed){
      const low=Math.min(0,...raw,...transformed),high=Math.max(1,...raw,...transformed);
      const X=value=>45+(value-low)*306/(high-low);
      let d=line(36,32,362,32)+line(36,99,362,99)+line(X(0),17,X(0),108,"plot-grid");
      raw.forEach((z,i)=>{
        const a=X(z),b=X(transformed[i]),dy=(i-1)*6;
        d+=line(a,32+dy,b,99+dy,"ink faint")+Art.circle(a,32+dy,3,'class="ctx-muted-dot"')+Art.circle(b,99+dy,4,'class="point"');
      });
      d+=txt(23,34,"z")+txt(45,123,fmt(low,2))+txt(351,123,fmt(high,2));
      return Art.svg(402,130,d,t("القيم الخام في الأعلى، وقيم المرحلة المختارة في الأسفل على المحور نفسه","Raw values above and the current stage below, on a common axis"));
    }
    function render(){
      const a=[2,4,n("third")], x=v("feature")==="a"?a:[10,10,10], mu=mean(x),vari=variance(x),e=n("epsilon");
      const diffs=x.map(z=>z-mu),squares=diffs.map(z=>z*z),normal=diffs.map(z=>z/Math.sqrt(vari+e));
      const headers=["A","B",["z","z − μ","(z − μ)²","ẑ"][stage]];
      const vals=[x,diffs,squares,normal][stage];
      const rows=vals.map((z,i)=>[a[i],10,fmt(z,5)]);
      $("prev").disabled=stage===0;$("next").disabled=stage===3;$("third").disabled=v("feature")==="b";
      const caption='<p class="bn-caption">'+bd((stage+1)+' / 4')+' · '+stages[stage]+'</p>';
      result(caption+traceColumn(x,vals)+table(headers,rows),[["μ",fmt(mu,4)],["v",fmt(vari,5)],["√(v + ε)",fmt(Math.sqrt(vari+e),5)],["Var(ẑ)",fmt(variance(normal),6)]]);
    }
    mount(t("كل صف مثال. تتبّع القيم من مواضعها الخام في أعلى الرسم إلى مواضعها بعد العملية في أسفله. تقرأ قيمها الدقيقة في العمود الأخير.","Each row is one example. Trace its raw position at the top to its transformed position below. The last table column gives the exact calculation for this stage."),
      select("feature",t("الخاصية","Feature"),["A","B"].map(x=>[x.toLowerCase(),x]),"a")+select("third",t("القيمة الثالثة لـ A","Third A value"),[2,4,6,10],6)+select("epsilon","ε",[.00001,.1,1],.00001)+btn("prev",t("السابق","Previous"))+btn("next",t("المرحلة التالية","Next stage")),render,{prev:()=>stage--,next:()=>stage++});
  }
  const peerOptions=[["2,6","2, 6"],["4,8","4, 8"],["4,4","4, 4"],["8,12","8, 12"]];
  const peers=()=>[4,...v("peers").split(",").map(Number)];
  function affine(){
    function render(){
      const bias=n("bias"),x=peers().map(z=>z+bias),mu=mean(x),sd=Math.sqrt(variance(x)+eps),g=n("gamma"),b=n("beta");
      const normalized=x.map(z=>(z-mu)/sd),u=normalized.map(z=>g*z+b);
      result(table(["z","ẑ","γẑ + β","tanh"],x.map((z,i)=>[z,fmt(normalized[i],4),fmt(u[i],4),fmt(Math.tanh(u[i]),4)])),[[t("متوسط الدفعة","Batch mean"),fmt(mu,3)],[t("المثال الأول بعد التوحيد","First standardized example"),fmt(normalized[0],4)],[t("قبل التنشيط","First preactivation"),fmt(u[0],4)]]);
    }
    mount(t("تتبّع الصف الأول. يُضاف الانحياز المشترك قبل حساب متوسط الدفعة، وتُضاف β بعد التوحيد.","Track the first row. The common bias is added before the batch mean is computed; β is added after standardization."),
      select("peers",t("رفيقا المثال 4","Peers of example 4"),peerOptions,"2,6")+range("gamma","γ",-3,3,.25,1)+range("beta","β",-2,2,.25,0)+select("bias",t("انحياز خطي مشترك","Common linear bias"),[-5,0,5],0),render);
  }
  function inference(){
    let mu=0,vari=1,count=0;
    function record(){
      const batch=peers(),m=n("momentum");
      mu=(1-m)*mu+m*mean(batch);
      vari=(1-m)*vari+m*variance(batch)*batch.length/(batch.length-1);
      count++;
    }
    function render(){
      const training=v("mode")==="train",batch=peers(),batchMu=mean(batch),batchVar=variance(batch);
      const out=(4-(training?batchMu:mu))/Math.sqrt((training?batchVar:vari)+eps);
      $("record").disabled=!training;
      const flow='<div class="ctx-shapes" dir="ltr"><div><strong>x</strong>4</div><span>→</span><div><strong>'+ (training?t("الدفعة","Batch"):t("الذاكرة","Buffers"))+'</strong>μ = '+fmt(training?batchMu:mu)+' · v = '+fmt(training?batchVar:vari)+'</div><span>→</span><div><strong>ẑ</strong>'+fmt(out,4)+'</div></div>';
      result(flow,[[t("الدفعات المسجّلة","Recorded batches"),count],["μ running",fmt(mu,4)],["v running",fmt(vari,4)],[t("خرج المثال 4","Output for input 4"),fmt(out,5)]],
        training?t("خرج التدريب من الدفعة الحالية. التسجيل يحدّث الذاكرة مرة واحدة.","Training output uses the current batch. Record updates the buffers once."):t("الخرج هنا يستخدم الذاكرة المجمّدة ويمكن حسابه لصف واحد.","This output uses frozen buffers and can be computed for a single row."));
    }
    mount(t("جرّب تسجيل دفعة واحدة بزخم 0.5 ثم بدّل الوضع. هنا γ = 1 وβ = 0.","Record one batch with momentum 0.5 and switch modes. Here γ = 1 and β = 0."),
      select("mode",t("الوضع","Mode"),[["train",t("التدريب","Training")],["eval",t("التقييم","Evaluation")]],"train")+select("peers",t("رفيقا المثال 4","Peers of example 4"),peerOptions,"2,6")+select("momentum",t("وزن الدفعة الجديدة","Momentum"),[.1,.5,1],.5)+btn("record",t("سجّل الدفعة","Record batch"))+btn("reset",t("صفّر السجل","Reset buffers")),render,{record,reset:()=>{mu=0;vari=1;count=0;}});
  }
  function fold(){
    function render(){
      const x=n("x"),y=n("y"),g=n("gamma"),mu=n("mu"),vari=n("var"),beta=-.5;
      const z=2*x-y+1,s=g/Math.sqrt(vari+eps),u=(z-mu)/Math.sqrt(vari+eps)*g+beta;
      const w=[2*s,-s],b=s*(1-mu)+beta, merged=w[0]*x+w[1]*y+b;
      result(table([t("المسار","Path"),t("التعبير","Expression"),t("قبل tanh","Before tanh")],[
        [t("خطي ثم تطبيع","Linear then BN"),"γ(z − μ)/√(v + ε) + β",fmt(u,7)],
        [t("خطي مدمج","Folded linear"),"w′₁x₁ + w′₂x₂ + b′",fmt(merged,7)]]),
        [["z",fmt(z)],["W′",w.map(a=>fmt(a,6)).join(", ")],["b′",fmt(b,6)],[t("الفارق المطلق","Absolute difference"),fmt(Math.abs(u-merged),9)]]);
    }
    mount(t("الأوزان الأصلية (2، −1)، والانحياز 1، وβ = −0.5. يطبَّق tanh بعد المسارين.","Original weights are (2, −1), bias is 1 and β = −0.5. Tanh follows both paths."),
      range("x","x₁",-5,5,1,3)+range("y","x₂",-5,5,1,1)+select("gamma","γ",[-2,0,1,2],2)+select("mu","μ",[-1,0,3],3)+select("var","v",[0,1,4],4),render);
  }
  if($("norm-hero")){
    const scales=[1,3,.25,-2];let pos=0;
    function redraw(){const w=scales[pos];$("norm-hero").innerHTML=tanhPlot(w);$("gain-status").textContent="w = "+w+"   ·   h′ = "+fmt(1-Math.tanh(w)**2);}
    redraw();$("change-gain").addEventListener("click",()=>{pos=(pos+1)%scales.length;redraw();});
  }else{
    ({start,saturation,"fan-in":fanIn,diagnose,normalize,affine,inference,fold})[$("lab").dataset.norm]();
  }

})();
