/* Character order is shared with the Python lab and the offline split tables. */
const Bigram = (() => {
  const alphabet = ".abcdefghijklmnopqrstuvwxyz";
  const size = alphabet.length;
  const sum = row => row.reduce((a,b)=>a+b,0);
  const zeros = () => Array.from({length:size},()=>Array(size).fill(0));
  function pairs(word) {
    const padded="."+word+".";
    return [...padded.slice(1)].map((next,i)=>[padded[i],next]);
  }
  function count(words) {
    const table=zeros();
    for(const word of words) for(const [a,b] of pairs(word)) table[alphabet.indexOf(a)][alphabet.indexOf(b)]++;
    return table;
  }
  function rowProb(row,alpha=0) {
    const denominator=sum(row)+size*alpha;
    return denominator ? row.map(n=>(n+alpha)/denominator) : null;
  }
  function countLoss(train,observed,alpha=0) {
    let total=0,loss=0;
    for(let i=0;i<size;i++){
      const p=rowProb(train[i],alpha);
      for(let j=0;j<size;j++){
        const n=observed[i][j];
        if(!n) continue;
        if(!p || !p[j]) return Infinity;
        loss-=n*Math.log(p[j]); total+=n;
      }
    }
    return loss/total;
  }
  function softmax(scores) {
    const max=Math.max(...scores), exps=scores.map(z=>Math.exp(z-max)), total=sum(exps);
    return exps.map(e=>e/total);
  }
  function networkLoss(weights,observed) {
    let loss=0,total=0;
    for(let i=0;i<size;i++){
      const row=weights[i], max=Math.max(...row), logZ=max+Math.log(sum(row.map(z=>Math.exp(z-max))));
      for(let j=0;j<size;j++) {loss+=observed[i][j]*(logZ-row[j]);total+=observed[i][j];}
    }
    return loss/total;
  }
  function update(weights,table,rate,strength) {
    const totals=table.map(sum), total=sum(totals);
    for(let i=0;i<size;i++){
      const p=softmax(weights[i]);
      for(let j=0;j<size;j++){
        const grad=(totals[i]*p[j]-table[i][j])/total + 2*strength*weights[i][j]/(size*size);
        weights[i][j]-=rate*grad;
      }
    }
  }
  function random(seed) {
    let state=seed>>>0;
    return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  }
  function draw(probabilities,u) {
    let cumulative=0, last=0;
    for(let j=0;j<size;j++){
      cumulative+=probabilities[j];
      if(probabilities[j]>0)last=j;
      if(u<cumulative)return j;
    }
    return last;
  }
  const toy=count(["emma","ella","ava"]);
  const full=BigramData.train.map((row,i)=>row.map((v,j)=>v+BigramData.dev[i][j]+BigramData.test[i][j]));
  return {alphabet,size,sum,zeros,pairs,count,rowProb,countLoss,softmax,networkLoss,update,random,draw,toy,full};
})();

(() => {
  const B=Bigram, A=B.alphabet, t=uiText;
  const $=id=>document.getElementById(id);
  const v=id=>$(id).value, n=id=>Number(v(id));
  const number=(x,k=3)=>x===Infinity?"∞":x===null?"—":Number(x.toFixed(k)).toString();
  const fmt=x=>x.toLocaleString(t("ar-EG","en"));
  const bd=value=>`<bdi class="number">${value}</bdi>`;
  const metrics=items=>`<div class="metrics">${items.map(([label,value])=>`<div><span>${label}</span>${bd(value)}</div>`).join("")}</div>`;
  const note=message=>`<p class="lab-note">${message}</p>`;
  const opts=(items,selected)=>items.map(([value,label])=>`<option value="${value}" ${String(value)===String(selected)?"selected":""}>${label}</option>`).join("");
  const select=(id,label,items,selected)=>`<label class="select-row">${label}<select id="${id}">${opts(items,selected)}</select></label>`;
  const letter=(id,label,selected)=>select(id,label,[...A].map(c=>[c,c]),selected);
  const button=(id,label)=>`<button class="lab-button" id="${id}" type="button">${label}</button>`;
  const textField=(id,label,initial)=>`<label class="bg-field">${label}<input id="${id}" value="${initial}" maxlength="36" dir="ltr" autocomplete="off" spellcheck="false"></label>`;
  const source=(custom=false,selected="toy")=>{
    const choices=[["toy",t("ثلاثة أسماء","Three names")],["full",t("كل الأسماء · ٣٢٬٠٣٣","All 32,033 names")]];
    if(custom)choices.push(["custom",t("أسمائي","My names")]);
    return select("bg-source",t("بيانات العدّ","Count dataset"),choices,selected);
  };
  const rowLabel=t("الحرف الحالي (الصف)","Current character (row)");
  const colLabel=t("الحرف التالي (العمود)","Next character (column)");
  const table=()=>v("bg-source")==="full"?B.full:B.toy;
  const validName=word=>/^[a-z]{1,36}$/.test(word);
  const invalid=t("اكتب اسمًا من ١ إلى ٣٦ حرفًا لاتينيًا (a–z).","Enter a name of 1–36 Latin letters (a–z).");
  function results(chart,summary){$("bg-chart").innerHTML=chart;$("bg-results").innerHTML=summary;}
  function mount(instruction,controls,refresh) {
    $("lab").innerHTML=`<p class="lab-intro">${instruction}</p><div class="controls bg-controls">${controls}</div><div id="bg-chart" class="bg-chart"></div><div id="bg-results" aria-live="polite"></div>`;
    $("lab").addEventListener("input",event=>refresh(event.target.id));
    refresh();
  }
  function action(id,handler){$(id).addEventListener("click",handler);}
  function tokenPath(word,step){
    const chars=[...("."+word+".")];
    return `<div class="token-path" dir="ltr">${chars.map((c,i)=>`<span class="${i===step?"from":i===step+1?"to":""}">${c}</span>`).join("")}</div>`;
  }
  function pairDrawing(from,to){
    let d=Art.path("M140 63C240 63 300 63 408 63",'class="ink"')+Art.path("M397 55L408 63L397 71",'class="ink"');
    d+=Art.circle(143,63,4,'class="pair-signal"');
    [[115,from,t("السياق","Context")],[436,to,t("الهدف","Target")]].forEach(([x,c,caption])=>{
      d+=Art.circle(x,63,27,'class="diagram-node"')+Art.circle(x,63,35,'class="orbit"')+Art.label(x,71,c,'class="bg-character"')+Art.label(x,128,caption,'class="layer-label"');
    });
    return Art.svg(550,151,d);
  }
  function bars(row,selected=-1) {
    const max=Math.max(...row,1e-10);
    let d=Art.line(36,130,582,130,'class="axis"')+Art.line(36,18,582,18,'class="plot-grid"');
    d+=Art.label(19,22,number(max,2),'class="axis-label"')+Art.label(19,133,"0",'class="axis-label"');
    row.forEach((q,j)=>{
      const x=42+j*20,h=q/max*112;
      d+=`<rect x="${x}" y="${130-h}" width="13" height="${h}" rx="2" class="bg-bar ${j===selected?"active":""}"><title>${A[j]} · ${number(q,4)}</title></rect>`+Art.label(x+6,149,A[j],'class="axis-label"');
    });
    return Art.svg(595,160,d);
  }
  function samplingLine(row,last){
    const left=22,width=551;
    let d="",cumulative=0;
    for(let j=0;j<B.size;j++){
      const q=row[j];if(!q)continue;
      const x=left+cumulative*width,w=q*width;
      const opacity = last?.next === j ? .95 : .28 + (j % 3) * .13;
      d+=`<rect x="${x}" y="27" width="${w}" height="25" fill="var(--gold)" fill-opacity="${opacity}" stroke="var(--deep)" stroke-width=".9"><title>${A[j]} · ${number(q,4)}</title></rect>`;
      if(w>22)d+=Art.label(x+w/2,44,A[j],'class="interval-symbol"');
      cumulative+=q;
    }
    if(last){
      const x=left+last.u*width;
      d+=Art.path(`M${x-4} 20h8l-4 6z`,'class="draw-marker"')+Art.label(Math.max(58,Math.min(537,x)),14,"u = "+number(last.u,4),'class="axis-label"');
    }
    d+=Art.label(left,68,"0",'class="axis-label"')+Art.label(left+width,68,"1",'class="axis-label"');
    return Art.svg(595,74,d);
  }
  function heatmap(matrix,selectedI,selectedJ){
    let d="";const max=Math.log1p(Math.max(...matrix.flat()));
    for(let i=0;i<27;i++){
      d+=Art.label(18,34+i*11,A[i],'class="matrix-label"')+Art.label(33+i*11,19,A[i],'class="matrix-label"');
      for(let j=0;j<27;j++){
        const x=28+j*11,y=25+i*11,opacity=.06+.94*Math.log1p(matrix[i][j])/(max||1);
        d+=`<rect data-row="${i}" data-col="${j}" x="${x}" y="${y}" width="10" height="10" fill="var(--gold)" fill-opacity="${opacity}"><title>${A[i]} → ${A[j]} · ${matrix[i][j]}</title></rect>`;
      }
    }
    d+=`<rect x="${27+selectedJ*11}" y="${24+selectedI*11}" width="12" height="12" class="selected-cell"/>`;
    return Art.svg(335,330,d);
  }
  function pairsLab(){
    let step=0;
    function refresh(changed){
      const word=v("word").toLowerCase();
      if(changed==="word")step=0;
      const ok=validName(word);
      $("pair-prev").disabled=!ok||step===0;
      $("pair-forward").disabled=!ok||step===word.length;
      if(!ok){results("",note(invalid));return;}
      const [a,b]=B.pairs(word)[step];
      results(tokenPath(word,step)+pairDrawing(a,b),metrics([[t("المثال","Example"),(step+1)+" / "+(word.length+1)],[t("المُدخل","Input"),a],[t("الهدف","Target"),b]]));
    }
    mount(t("اكتب اسمًا ثم حرّك النافذة حرفًا واحدًا. النقطة من طرف النموذج رمز للبداية أو النهاية.","Enter a name and slide the window one character at a time. The model adds the two boundaries."),textField("word",t("الاسم","Name"),"emma")+button("pair-prev",t("السابق","Previous"))+button("pair-forward",t("التالي","Next")),refresh);
    action("pair-prev",()=>{step--;refresh();});action("pair-forward",()=>{step++;refresh();});
  }
  function countsLab(){
    function refresh(){
      const custom=v("bg-source")==="custom";
      $("custom-label").hidden=!custom;
      let data=table();
      if(custom){
        const words=v("custom-words").toLowerCase().trim().split(/\s+/);
        if(!words.every(validName)){results("",note(invalid));return;}
        data=B.count(words);
      }
      const i=A.indexOf(v("row")),j=A.indexOf(v("col"));
      results(heatmap(data,i,j),metrics([[t("الخلية","Selected cell"),A[i]+" → "+A[j]],[t("عددها","Count"),fmt(data[i][j])],[t("مجموع الصف","Row total"),fmt(B.sum(data[i]))],[t("كل الانتقالات","All transitions"),fmt(B.sum(data.map(B.sum)))]]));
    }
    mount(t("اختر خلية بالنقر أو بمحدّدي الصف والعمود. لإضافة سجلات اختر «أسمائي». يعكس السطوع العدّ على مقياس لوغاريتمي.","Click a cell or use the row and column selectors. Choose “My names” to edit the records. Brightness uses a logarithmic count scale."),
      source(true)+`<label id="custom-label" class="bg-field">${t("أسماء تفصل بينها مسافات","Names separated by spaces")}<textarea id="custom-words" dir="ltr" maxlength="2000" rows="2">emma ella ava</textarea></label>`+letter("row",rowLabel,"e")+letter("col",colLabel,"m"),refresh);
    $("bg-chart").addEventListener("click",ev=>{const cell=ev.target.closest("[data-row]");if(cell){$("row").value=A[cell.dataset.row];$("col").value=A[cell.dataset.col];refresh();}});
  }
  function rowsLab(){
    function refresh(){
      const row=table()[A.indexOf(v("row"))],p=B.rowProb(row),j=A.indexOf(v("col"));
      if(!p){results("",note(t("مجموع الصف صفر. اختر سياقًا مشاهدًا أو انتقل إلى تجربة التنعيم.","This row has zero observations. Choose an observed context or explore smoothing.")));return;}
      results(bars(p,j),metrics([[t("عدّ الخلية","Cell count"),fmt(row[j])],[t("مقام الصف","Row denominator"),fmt(B.sum(row))],["P("+A[j]+" | "+v("row")+")",number(p[j],5)],[t("مجموع الاحتمالات","Probability sum"),number(B.sum(p))]]));
    }
    mount(t("اختر سياقًا وقارن الحروف الممكنة. يعرض الرسم توزيع الصف كاملًا.","Choose a context and compare its possible successors. The chart shows the entire row."),source()+letter("row",rowLabel,"a")+letter("col",colLabel,"."),refresh);
  }
  function sampleLab(){
    let rng,sequence,current,stopped,last;
    function restart(){rng=B.random(n("seed"));sequence="";current=0;stopped=false;last=null;}
    function step(){
      const p=B.rowProb(table()[current]),u=rng(),next=B.draw(p,u);
      last={from:current,next,u,p:p[next]};current=next;
      if(next===0)stopped=true;else sequence+=A[next];
      if(sequence.length>=40)stopped=true;
    }
    function refresh(changed){
      if(!rng||changed==="seed"||changed==="bg-source")restart();
      const p=B.rowProb(table()[last?last.from:current]);
      $("one-draw").disabled=stopped;$("finish-word").disabled=stopped;
      let status=stopped?(current===0?t("اكتمل الاسم بسحب النقطة.","A sampled boundary ended the name."):t("توقّف عند حدّ ٤٠ حرفًا دون سحب النهاية.","Stopped at the 40-letter limit without drawing the boundary.")):t("جاهز للسحبة التالية.","Ready for the next draw.");
      results(bars(p,last?.next)+samplingLine(p,last),metrics([[t("الاسم حتى الآن","Name so far"),sequence||"—"],[t("آخر انتقال","Last transition"),last?A[last.from]+" → "+A[last.next]:"—"],["u",last?number(last.u,5):"—"],[t("احتماله","Its probability"),last?number(last.p,5):"—"]])+note(status));
    }
    mount(t("ابدأ من النقطة واسحب حرفًا. ارتفاع كل عمود هو احتمال الحرف، وعرض حصّته على خط الأعداد هو الاحتمال نفسه. يشير المثلث إلى موضع السحبة التي اختارت الحرف.","Start at the boundary and draw a character. Its bar height and its interval width encode the same probability. The triangle marks the draw that selected the character."),
      source()+select("seed",t("البذرة","Seed"),[7,42,101,2026].map(x=>[x,x]),7)+button("one-draw",t("اسحب حرفًا","Draw one character"))+button("finish-word",t("أكمل الاسم","Finish the name"))+button("reset",t("إعادة بالبذرة نفسها","Replay seed")),refresh);
    action("one-draw",()=>{step();refresh();});action("finish-word",()=>{while(!stopped)step();refresh();});action("reset",()=>{restart();refresh();});
  }
  function scoreLab(){
    function refresh(){
      const word=v("word").toLowerCase();if(!validName(word)){results("",note(invalid));return;}
      const data=table(),alpha=n("alpha");let loss=0,missing=false,zero=false;
      const rows=B.pairs(word).map(([a,b])=>{
        const row=B.rowProb(data[A.indexOf(a)],alpha),p=row?row[A.indexOf(b)]:null;
        const cost=p===null?null:p===0?Infinity:-Math.log(p);
        if(p===null)missing=true;else if(!p)zero=true;else loss+=cost;
        return `<tr><td>${bd(a+" → "+b)}</td><td>${bd(number(p,5))}</td><td>${bd(number(cost,5))}</td></tr>`;
      }).join("");
      const average=zero?Infinity:missing?null:loss/(word.length+1),joint=zero?0:missing?null:Math.exp(-loss);
      results(`<div class="table-wrap"><table><thead><tr><th>${t("زوج الحروف","Pair")}</th><th>P</th><th>−ln P</th></tr></thead><tbody>${rows}</tbody></table></div>`,metrics([[t("احتمال الاسم","Name probability"),joint!==null&&joint>0&&joint<.000001?joint.toExponential(3):number(joint,6)],[t("متوسط الخسارة","Mean loss"),number(average,5)]])+(missing?note(t("الشرطة تعني أن صف السياق بلا مشاهدات.","A dash means the context row has no observations.")):""));
    }
    mount(t("قارن emma وeva. اعثر على أول انتقال لا تدعمه البيانات ثم جرّب إضافة عدّ افتراضي.","Compare emma and eva. Find the first unsupported transition, then add a pseudocount."),
      source()+textField("word",t("اسم التقييم","Name to score"),"emma")+select("alpha","α",[[0,"0"],[1,"1"]],0),refresh);
  }
  const strengths=[0,.01,.1,1,10,100];
  function smoothLab(){
    let reveal=false;
    const comparisons=strengths.map(a=>[B.countLoss(BigramData.train,BigramData.train,a),B.countLoss(BigramData.train,BigramData.dev,a)]);
    function refresh(changed){
      if(changed==="alpha")reveal=false;
      const a=n("alpha"),k=strengths.indexOf(a),i=A.indexOf(v("row")),j=A.indexOf(v("col"));
      const row=B.rowProb(BigramData.train[i],a);
      const lines=strengths.map((v,index)=>`<tr class="${index===k?"chosen-row":""}"><td>${bd(v)}</td><td>${bd(number(comparisons[index][0],5))}</td><td>${bd(number(comparisons[index][1],5))}</td></tr>`).join("");
      $("reveal").disabled=reveal;
      results(`<div class="table-wrap"><table><caption>${t("متوسط الخسارة لكل انتقال","Mean loss per transition")}</caption><thead><tr><th>α</th><th>${t("التدريب","Training")}</th><th>${t("التحقّق","Validation")}</th></tr></thead><tbody>${lines}</tbody></table></div>`,metrics([["P("+A[j]+" | "+A[i]+")",number(row?row[j]:null,6)],[t("خسارة الاختبار","Test loss"),reveal?number(B.countLoss(BigramData.train,BigramData.test,a),5):"—"]])+note(t("السجلات في التدريب والتحقّق والاختبار على الترتيب","Records in training, validation, and test respectively")+" "+bd(BigramData.sizes.join(" / "))));
    }
    mount(t("اختر مقدار التنعيم من نتائج التحقّق. تعرض الخلية أثره على انتقال تختاره.","Choose a smoothing strength using validation. Inspect its effect on a transition of your choice."),select("alpha","α",strengths.map(x=>[x,x]),1)+letter("row",rowLabel,"e")+letter("col",colLabel,"v")+button("reveal",t("كشف نتيجة الاختبار","Reveal test score")),refresh);
    action("reveal",()=>{reveal=true;refresh();});
  }
  function logitsLab(){
    const weights=B.zeros();
    function refresh(changed){
      const i=A.indexOf(v("row")),j=A.indexOf(v("col"));
      if(changed==="weight")weights[i][j]=n("weight");else $("weight").value=weights[i][j];
      const p=B.softmax(weights[i]);
      $("weight-out").value=number(weights[i][j],5);
      results(bars(p,j),metrics([[t("فهرس الواحد","Active one-hot index"),i],["W["+i+", "+j+"]",number(weights[i][j],5)],[t("احتمال الحرف المختار","Selected probability"),number(p[j],6)],[t("مجموع الصف","Row sum"),number(B.sum(p))]]));
    }
    mount(t("حرّك الوزن المحدّد ثم غيّر الصف أو العمود. يحتفظ كل وزن بقيمته داخل التجربة.","Move the selected weight, then switch rows or columns. Each weight keeps its value during the experiment."),
      letter("row",rowLabel,"e")+letter("col",colLabel,"m")+`<label class="range"><span>${t("درجة الحرف","Character score")} <output id="weight-out" for="weight"></output></span><input id="weight" dir="ltr" type="range" min="-6" max="6" step="0.01" value="0"></label>`+button("double",t("اضبط على ln 2","Set to ln 2"))+button("zero",t("تصفير الأوزان","Zero all weights")),refresh);
    action("double",()=>{weights[A.indexOf(v("row"))][A.indexOf(v("col"))]=Math.log(2);refresh();});
    action("zero",()=>{weights.forEach(row=>row.fill(0));refresh();});
  }
  function learningCurve(history){
    const max=history.reduce((a,b)=>Math.max(a,b),3.4),min=history.reduce((a,b)=>Math.min(a,b),2.3),end=Math.max(history.length-1,1);
    const pts=[], stride=Math.max(1,Math.ceil(end/480));
    for(let i=0;i<history.length;i++){
      if(i%stride===0||i===end)pts.push([43+480*i/end,145-116*(history[i]-min)/(max-min)]);
    }
    let d=Art.line(43,20,43,145,'class="axis"')+Art.line(43,145,530,145,'class="axis"')+Art.label(23,30,number(max,2),'class="axis-label"')+Art.label(23,145,number(min,2),'class="axis-label"')+Art.label(44,165,"0",'class="axis-label"')+Art.label(518,165,end,'class="axis-label"');
    d+=Art.path(pts.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" "),'class="ink"')+Art.circle(...pts.at(-1),4,'class="point"');
    return Art.svg(552,175,d);
  }
  function fitLab(){
    let W,history,rng,sample;
    const N=BigramData.train;
    function reset(){W=B.zeros();history=[B.networkLoss(W,N)];rng=B.random(42);sample=null;}
    reset();
    function refresh(){
      const i=A.indexOf(v("row")),j=A.indexOf(v("col")),lambda=n("reg"),penalty=lambda*B.sum(W.map(r=>B.sum(r.map(x=>x*x))))/729;
      const p=B.softmax(W[i])[j],emp=B.rowProb(N[i])[j],data=history.at(-1);
      results(learningCurve(history),metrics([[t("الخطوة","Step"),history.length-1],[t("خسارة التدريب","Training NLL"),number(data,5)],[t("خسارة التحقّق","Validation NLL"),number(B.networkLoss(W,BigramData.dev),5)],[t("العقوبة","Penalty"),number(penalty,6)],[t("احتمال الشبكة","Network probability"),number(p,5)],[t("احتمال العدّ","Count probability"),number(emp,5)]])+(sample!==null?note(t("عيّنة من الشبكة","Network sample")+" "+bd(sample||t("اسم فارغ","empty name"))):""));
    }
    function train(k){for(let j=0;j<k;j++){B.update(W,N,n("rate"),n("reg"));history.push(B.networkLoss(W,N));}sample=null;refresh();}
    mount(t("يرسم المنحنى خسارة بيانات التدريب بعد كل تحديث. عدّل معدل التعلّم أو التنظيم وقارن من البداية نفسها.","The curve shows training data loss after each update. Vary the learning rate or regularization and compare from the same initialization."),
      select("rate",t("معدل التعلّم","Learning rate"),[1,10,50].map(x=>[x,x]),10)+select("reg","λ",[0,.01,.1,1].map(x=>[x,x]),0)+letter("row",rowLabel,".")+letter("col",colLabel,"a")+button("train",t("خطوة تدريب","Train one step"))+button("batch",t("٥٠ خطوة","Train 50 steps"))+button("sample-net",t("ولّد من الأوزان","Sample current weights"))+button("restart",t("من البداية","Reset")),refresh);
    action("train",()=>train(1));action("batch",()=>train(50));action("restart",()=>{reset();refresh();});
    action("sample-net",()=>{
      let i=0;sample="";
      for(let k=0;k<40;k++){i=B.draw(B.softmax(W[i]),rng());if(!i)break;sample+=A[i];}
      if(sample.length===40)sample+="…";
      refresh();
    });
  }
  const hero=$("bigram-hero");
  if(hero){
    let s=0;const word="emma",ps=B.pairs(word);
    function redraw(){hero.innerHTML=tokenPath(word,s)+pairDrawing(...ps[s]);$("pair-status").textContent=(s+1)+" / "+ps.length+"  ·  "+ps[s].join(" → ");}
    redraw();action("pair-next",()=>{s=(s+1)%ps.length;redraw();});
  }else{
    const labs={pairs:pairsLab,counts:countsLab,rows:rowsLab,sample:sampleLab,score:scoreLab,smooth:smoothLab,logits:logitsLab,fit:fitLab};
    labs[$("lab").dataset.bigram]();
  }
})();
