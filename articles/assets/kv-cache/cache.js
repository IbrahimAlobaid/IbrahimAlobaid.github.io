'use strict';
const $=id=>document.getElementById(id), en=document.documentElement.lang==='en', tr=(ar,eng)=>en?eng:ar;
const ink='#172028',slate='#465967',steel='#a4b0b6',red='#ff4628',paper='#fafbf9',mist='#e2e7e9';
const f=(x,n=3)=>(Math.abs(x)<.5*10**-n?0:x).toFixed(n);
const txt=(x,y,t,size=19,color=ink,w=600,anchor='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" text-anchor="'+anchor+'" font-weight="'+w+'">'+t+'</text>';
const line=(x,y,X,Y,c=steel,w=1,dash='none')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>';
const circle=(x,y,r,fill='none',c='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'"/>';
function choose(id,i){[...$(id).children].forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)))}
function buttons(id,fn){[...$(id).children].forEach((el,i)=>el.onclick=()=>{choose(id,i);fn(i)})}
const bind=(id,fn)=>{$(id).oninput=()=>fn(+$(id).value);$(id).oninput()};
const sections=[...document.querySelectorAll('section')];
$('toc').innerHTML=sections.map((s,i)=>'<a href="#'+s.id+'"><bdi>0'+(i+1)+'</bdi>'+s.dataset.title+'</a>').join('');
document.querySelector('.language').onclick=function(){this.hash=location.hash};
function progress(){
 let n=0;sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<innerHeight*.32)n=i});
 [...$('toc').children].forEach((e,i)=>e.classList.toggle('active',n===i));
 $('progress').style.width=100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+'%';
}
addEventListener('scroll',progress,{passive:true});addEventListener('resize',progress);progress();
const range=n=>Array.from({length:n},(_,i)=>i+1);
const val=id=>+$(id).value;
const show=(id,t)=>$(id).textContent=t;
const init=(id,i,fn)=>{buttons(id,fn);choose(id,i);fn(i)};
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function motion(){
 document.documentElement.classList.toggle('pause',paused);
 show('motion',paused?tr('▷ تشغيل الحركة','▷ Play motion'):tr('Ⅱ إيقاف الحركة','Ⅱ Pause motion'));
 $('motion').setAttribute('aria-pressed',String(paused));
}
motion();
const words=['Time','flies','fast'];
const rect=(x,y,w,h,fill,stroke='none',r=8)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.6" rx="'+r+'"/>';
const box=(x,y,w,h,label,color,size=20)=>rect(x,y,w,h,color,color===paper?steel:'none')+txt(x+w/2,y+h/2+size*.34,label,size,color===ink||color===slate?paper:ink);
const group=(s,delay=0)=>'<g class="arrive" style="animation-delay:'+delay+'ms">'+s+'</g>';
const path=(d,c=slate)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="2" fill="none"/>';
const pulse=(d,delay=0)=>'<circle class="pulse" r="6" stroke="'+paper+'" stroke-width="1.5" fill="'+ink+'" style="animation-delay:'+delay+'ms;offset-path:path(\''+d+'\')"/>';
init('modes',0,mode=>{
 let wires='',cells='',dots='';
 words.forEach((word,i)=>{
  const x=100+170*i,hot=mode||i===2,c=hot?red:slate;
  cells+=box(x-69,16,138,49,word,hot?ink:paper,24);
  const down='M'+x+' 65 V97';
  wires+=path(down,hot?ink:steel);
  if(hot)dots+=pulse(down);
  cells+=group(rect(x-70,98,140,81,paper,c,12)+box(x-61,108,57,61,'K'+(i+1),c,23)+box(x+4,108,57,61,'V'+(i+1),c,23),i*75);
  const d='M'+x+' 179 V203 Q'+x+' 228 '+(x+(1-i)*25)+' 228 H270 V267';
  wires+=path(d);dots+=pulse(d,920);
 });
 cells+=box(173,267,194,56,'Attention',ink,23)+box(414,267,82,56,'Q₃',red,24);
 const q='M509 41 H525 V295 H496',read='M414 295 H367';
 wires+=path(q)+path(read);
 $('heroNet').innerHTML=wires+cells+dots+pulse(q)+pulse(read,920);
 show('heroNote',mode?tr('نحسب الأزواج الثلاثة مجددًا. نعرض استعلام الصف الأخير فقط.','Compute all three pairs again. Only the final query is shown.'):tr('نقرأ زوجين محفوظين بالرمادي ونحسب زوجًا واحدًا بالبرتقالي.','Read two stored pairs in gray and compute one new pair in orange.'));
});
let timer;
function stopSteps(){clearInterval(timer);timer=null;show('play',tr('تشغيل ▷','Play ▷'))}
function pass(i){
 choose('rounds',i);
 let s='';
 const labels=en?['INPUT','CACHE','NEXT']:['المدخل','الذاكرة','التالي'];
 labels.forEach((label,j)=>s+=txt(46,58+90*j,label,en?17:19,slate));
 const x=j=>96+j*144,mid=x(i)+65;
 for(let j=0;j<=i;j++){
  s+=group(box(x(j),112,130,56,'K'+(j+1)+'   V'+(j+1),j===i?red:slate,22),j===i?140:0);
  s+=line(x(j)+65,168,x(j)+65,187,slate,2);
 }
 s+=line(161,187,mid,187,slate,2)+line(mid,187,mid,210,slate,2)+line(mid,78,mid,111,ink,2);
 s+=box(x(i),22,130,56,words[i],ink,24)+group(box(x(i),210,130,56,words[i+1]||'?',paper,24),330);
 $('history').innerHTML=s;
 show('slow',[1,3,6][i]);show('quick',i+1);
 show('stepNote',[
 tr('دخلت Time وحدها. اخترنا flies من الدرجات، ولم نمرّرها بعد.','Only Time went in. We selected flies from the scores but have not fed it back yet.'),
 tr('دخلت flies وقرأت من الزوج الأول ومن زوجها الجديد. اخترنا fast.','We fed in flies. It read the saved pair and its own new pair. We selected fast.'),
 tr('دخلت fast. استُخدم زوج Time مرتين بعد إنشائه وزوج flies مرة واحدة.','We fed in fast. The pair for Time has now been reused twice, the pair for flies once.')
 ][i]);
}
init('rounds',0,i=>{stopSteps();pass(i)});
$('play').onclick=()=>{
 if(timer){stopSteps();return}
 paused=false;motion();let i=0;pass(i);show('play',tr('توقّف □','Stop □'));
 timer=setInterval(()=>{pass(++i);if(i===2)stopSteps()},2200);
};
$('motion').onclick=()=>{paused=!paused;motion();if(paused)stopSteps()};
init('queries',2,i=>{
 let s='';
 for(let j=0;j<3;j++){
  const x=99+124*j;
  s+=txt(x+56,34,'K'+(j+1),21)+txt(48,83+76*j,'Q'+(j+1),22,j===i?ink:slate);
  for(let k=0;k<3;k++){
   const on=k===i&&j<=i;
   const cell=box(x,48+k*76,111,53,j>k?'×':'q'+(k+1)+' · k'+(j+1),j>k?mist:on?red:slate,20);
   s+=on?group(cell,75*j):cell;
  }
 }
 $('matrixView').innerHTML=s;
 show('rowFormula','z'+(i+1)+' = '+range(i+1).map(j=>'α'+(i+1)+j+' v'+j).join(' + '));
 show('rowNote',[tr('الأول يرى نفسه فقط. لا تتغيّر نتيجة هذا الصف بإضافة كلمتين.','The first token sees only itself. Two later arrivals cannot change this row.'),tr('الثاني يرى الأول ونفسه، والثالث محجوب.','The second token sees the first and itself. The third is masked.'),tr('الصف الثالث وحده يستخدم مفتاح fast. كل علامة × تعني وزنًا يساوي صفرًا.','Only row three uses the key for fast. Each × denotes zero weight.')][i]);
});
// Independent full pass and incremental read over immutable prefix pairs.
const prefix=[[1,0,1],[0,1,2]];
const project=([a,b,c])=>({k:[a,b],v:[b,c]});
const saved=prefix.map(project);
function read(q,entries){
 const scores=entries.map(({k})=>(q[0]*k[0]+q[1]*k[1])/Math.SQRT2);
 const exps=scores.map(s=>Math.exp(s-Math.max(...scores)));
 const total=exps.reduce((a,b)=>a+b,0),w=exps.map(x=>x/total);
 return {w,z:[0,1].map(j=>entries.reduce((s,p,i)=>s+w[i]*p.v[j],0))};
}
const vec=(xs,precision)=>'['+xs.map(x=>precision?f(x,precision):x).join(', ')+']';
let fault=0;
function lab(){
 const c=val('coord'),x=[1,1,c],q=[c,1],fresh=read(q,[...prefix,x].map(project));
 const entries=[...saved,project(x)].map((p,i)=>({...p,label:words[i]}));
 if(fault===1)entries.shift();
 if(fault===2)[entries[0].v,entries[1].v]=[entries[1].v,entries[0].v];
 const cache=read(q,entries),delta=Math.max(...cache.z.map((x,i)=>Math.abs(x-fresh.z[i])));
 show('cNum',c);show('query','x₃ = '+vec(x)+' → q₃ = '+vec(q));
 $('pairs').innerHTML='<div><b>x</b><b>K</b><b>V</b><b>α</b></div>'+entries.map((p,i)=>'<div><b>'+p.label+'</b><span>'+vec(p.k)+'</span><span>'+vec(p.v)+'</span><span style="--p:'+100*cache.w[i]+'%">'+f(cache.w[i])+'</span></div>').join('');
 show('fresh',vec(fresh.z,3));show('cached',vec(cache.z,3));
 show('difference',tr('أكبر فرق مطلق ','Largest absolute difference ')+f(delta,4)+' · '+(fault===0?tr('تطابق المساران.','Both paths agree.'):delta<1e-9?tr('تطابق عارض رغم الخطأ. غيّر المنزلق.','A coincidental match despite the bug. Move the slider.'):tr('اختلف الخرج.','The outputs differ.')));
}
init('faults',0,i=>{fault=i;lab()});bind('coord',lab);
$('resetLab').onclick=()=>{fault=0;choose('faults',0);$('coord').value=0;lab()};
let wrong=false;
function offset(){
 const past=val('past'),n=val('chunk'),t=past+n,w=Math.min(108,458/t),x=283-t*w/2+22;
 show('pastNum',past);show('newNum',n);show('shape',n+' × '+t);
 let s='',missed=0;
 for(let j=0;j<t;j++){
  s+=txt(x+(j+.5)*w,37,'K'+j,20,j<past?slate:ink);
  for(let i=0;i<n;i++){
   const allow=j<=past+i,bug=wrong&&allow&&j>i;
   if(bug)missed++;
   s+=group(box(x+j*w+3,54+62*i,w-6,52,bug?'!':allow?'✓':'×',bug?red:allow?ink:mist),i*60);
  }
 }
 for(let i=0;i<n;i++)s+=txt(x-36,88+i*62,'Q'+(past+i),21);
 $('offsetGrid').setAttribute('viewBox','0 0 540 '+(60+n*62));
 $('offsetGrid').innerHTML=s;
 show('offsetNote',missed?tr('حُجبت '+missed+' قراءات صالحة. أضف طول البادئة إلى رقم الصف.','Blocked '+missed+' valid reads. Add the prefix length to the row index.'):tr('عدد المفاتيح المتاحة للصف الأول '+(past+1)+'. لم نفقد أي قراءة.','Keys visible to the first row: '+(past+1)+'. No reads are missing.'));
}
init('align',0,i=>{wrong=!!i;offset()});bind('past',offset);bind('chunk',offset);
const fmt=x=>x.toLocaleString('en-US');
function work(){
 const p=val('promptLen'),g=val('gen'),a=g*p+g*(g-1)/2,b=p+g-1;
 show('pNum',p);show('gNum',g);show('allWork',fmt(a));show('cacheWork',fmt(b));
 $('workBar').style.width=b/a*100+'%';
 show('economy',g===1?tr('خطوة واحدة لملء الذاكرة، ولا توجد جولة لاحقة للاستفادة منها.','One prefill pass with no later step to benefit from reuse.'):tr('تجنّبنا حساب '+fmt(a-b)+' زوجًا. حُسب مفتاح الكلمة الأولى مرة واحدة بدلًا من '+g+'.','Skipped '+fmt(a-b)+' pair computations. The first key was computed once instead of '+g+' times.'));
}
bind('promptLen',work);bind('gen',work);
$('benchmark').onclick=()=>{$('promptLen').value=4;$('gen').value=200;work()};
let heads=8;
function memory(){
 const t=2**val('tokens'),b=val('batch'),bytes=2*32*heads*128*2;
 show('tNum',fmt(t));show('bNum',b);show('perToken',bytes/1024+' KiB');
 const mib=bytes*t*b/2**20;
 show('totalMem',mib<1024?fmt(mib)+' MiB':fmt(mib/1024)+' GiB');
}
init('sharing',1,i=>{
 heads=[32,8,1][i];
 const at=(j,n)=>52+(j+.5)*480/n;
 let s=txt(23,34,'Q',19)+txt(23,128,'KV',18);
 for(let j=0;j<32;j++){
  const k=Math.floor(j*heads/32),x=at(j,32),hot=k===0;
  s+=line(x,39,at(k,heads),111,hot?red:steel,hot?2.2:1.2)+circle(x,29,6.2,hot?red:ink);
 }
 for(let k=0;k<heads;k++)s+=rect(at(k,heads)-6,111,12,24,k===0?red:ink,'none',3);
 $('sharingPlot').innerHTML=group(s);memory();
});
bind('tokens',memory);bind('batch',memory);
$('resetMem').onclick=()=>{$('batch').value=1;$('tokens').value=13;$('sharing').children[1].click()};
function edit(i){
 const n=i<0?3:i;
 choose('edit',i);
 Array.from($('edit').children).forEach((btn,j)=>btn.textContent=j===i?['Life','moves','slowly'][j]:words[j]);
 $('valid').innerHTML=words.map((w,j)=>'<b class="'+(j>=n?'new':'')+'">K'+(j+1)+' · V'+(j+1)+'</b>').join('');
 show('editNote',[
 tr('تغيّر أول رمز. نعيد حساب المواضع الثلاثة.','The first token changed. Recompute all three positions.'),
 tr('نحتفظ بالزوج الأول فقط. قد يتغيّر تمثيل fast في الطبقات اللاحقة.','Keep only the first pair. The representation of fast may change in later layers.'),
 tr('نحتفظ بأول زوجين ونعيد حساب الموضع الأخير.','Keep two pairs and recompute the last position.'),
 tr('لم يتغيّر النص. الأزواج الثلاثة صالحة.','The text is unchanged. All three pairs are valid.')
 ][n]);
}
init('edit',-1,edit);$('restore').onclick=()=>edit(-1);
const quiz=[
 [tr('بعد معالجة Time واختيار flies مباشرة، كم زوجًا حُفظ في رأس واحد؟','Just after processing Time and selecting flies, how many pairs are cached per head?'),['1','2','0'],0,tr('لم نُدخل flies بعد.','We have not processed flies yet.')],
 [tr('ما الذي يحتاجه الاستعلام الجديد من الرموز الماضية؟','What does the new query need from earlier tokens?'),['Q','K + V','Q + K'],1,tr('نقارن بالمفاتيح ونمزج القيم.','Compare with keys and mix values.')],
 [tr('أربعة مواضع محفوظة. كم مفتاحًا يرى الرمز الجديد في الانتباه الكامل؟','Four positions are cached. How many keys can the new token see in full attention?'),['1','4','5'],2,tr('نضيف مفتاح الرمز نفسه إلى الأربعة.','Include the current key along with the four stored ones.')],
 [tr('عند مضاعفة طول السياق وعدد السلاسل مع ثبات الباقي، كم يصبح الحجم؟','Double both sequence length and batch size, holding everything else fixed. How does KV storage scale?'),['× 2','× 4','× 8'],1,tr('يتناسب الحجم طرديًا مع كل عامل.','The size scales linearly with each factor.')],
 [tr('عدّلنا الكلمة الثانية من ثلاث. كم موضعًا نضمن بقاءه صالحًا في كل الطبقات؟','The second of three words changes. How many positions are guaranteed reusable across every layer?'),['1','2','3'],0,tr('البادئة المشتركة كلمة واحدة. قد تقرأ الثالثة من الثانية.','Only one word is common to the prefix. The third may read the second.')]
];
const correct=new Set();
quiz.forEach(([question,choices,answer,why],i)=>{
 const block=document.createElement('div');block.className='question';
 block.innerHTML='<strong>'+(i+1)+' · '+question+'</strong>'+choices.map(c=>'<button aria-pressed="false"><bdi>'+c+'</bdi></button>').join('')+'<div role="status"></div>';
 const options=[...block.querySelectorAll('button')];
 options.forEach((b,j)=>b.onclick=()=>{
 let ok=j===answer;
 options.forEach((o,k)=>{o.setAttribute('aria-pressed',String(j===k));o.classList.toggle('correct',ok&&k===j)});
 ok?correct.add(i):correct.delete(i);
 block.lastChild.innerHTML='<div class="stepnote">'+(ok?tr('صحيح. ','Correct. '):tr('حاول مرة أخرى. ','Try again. '))+why+'</div>';
 $('score').textContent=tr('الإجابات الصحيحة ','Correct answers ')+correct.size+' / '+quiz.length;
 });
 $('quiz').appendChild(block)
});
