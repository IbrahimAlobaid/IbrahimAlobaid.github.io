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
// Each edge points from an input state to the next layer, including a single stay.
function sources(mode,t,l){
 const all=range(t);
 if(mode===0)return all.filter(u=>u===t||Number.isInteger(Math.log2(t-u)));
 if(mode===1)return all.slice(-3);
 if(mode===2)return all;
 if(mode===3)return all.filter(u=>u===t||t-u===2**(l-1));
 if(mode===4){
  let seed=157*t+997*l;
  const pool=all.slice(0,-1),picked=[t];
  while(pool.length&&picked.length<3){
   seed=(seed*1664525+1013904223)>>>0;
   picked.push(pool.splice(Math.floor(seed/4294967296*pool.length),1)[0]);
  }
  return picked;
 }
 return all.filter(u=>u===1||t-u<3);
}
function draw(id,n,L,h,path,mode,rows,reader=0){
 const x=t=>65+(t-1)*440/(n-1),y=l=>h-37-l*(h-71)/L;
 const r=n===5?17:14, depth=rows?rows.length-1:L;
 let bg='',edges='',front='',nodes='',d='';
 for(let l=0;l<=L;l++){
  bg+=txt(22,y(l)+6,'L'+l,16,slate)+line(49,y(l),522,y(l),mist,1,'3 5');
  for(const t of range(n)){
   const hot=reader?t===reader:path[l]===t;
   const on=rows?!!rows[l]?.[t]?.length:reader&&t<reader&&l<L;
   const c=hot?red:on?slate:paper;
   if(l>0&&l<=depth){
    for(const u of sources(mode,t,l)){
     if(id==='pathNet'&&(l===1?u!==1:t!==5))continue;
     if(reader&&t!==reader&&t!==u)continue;
     const focus=reader?t===reader&&u===t:hot&&u===path[l-1];
     const active=reader?t===reader:rows&&rows[l-1][u].length;
     const edge=line(x(u),y(l-1),x(t),y(l),focus?red:active?slate:'#cdd6da',focus?4.6:active?1.9:1);
     if(focus)front+=edge;else edges+=edge;
    }
   }
   if(hot&&!reader)d+=(l?' L':'M')+x(t)+' '+y(l);
   nodes+='<g '+(hot||on?'class="arrive" style="animation-delay:'+l*.055+'s"':'')+'>'+circle(x(t),y(l),r,c,hot?ink:on?slate:steel,hot?2:1.3)+txt(x(t),y(l)+6,t,18,hot?ink:on?paper:slate)+'</g>';
  }
 }
 const signal=d&&path.length>1?'<circle class="signal" r="7" fill="'+ink+'" stroke="white" stroke-width="2" style="offset-path:path(\''+d+'\')"/>':'';
 $(id).innerHTML=bg+edges+front+nodes+signal;
}
init('routes',0,i=>{
 draw('heroNet',8,3,334,[[1,2,4,8],[1,3,5,7],[1,8,8,8]][i],i);
 show('routeNote',[tr('من الأسفل إلى الأعلى، قفزات 1 ثم 2 ثم 4 توصلنا إلى الثامن.','Read upward. Jumps of 1, 2 and 4 reach token eight.'),tr('خطوتان في كل طبقة. نصل إلى السابع وينقصنا موضع واحد.','Two positions per layer. We stop one short at seven.'),tr('يقرأ الثامن من الأول فورًا، ثم يحتفظ بالإشارة في عموده.','Eight can read one immediately, then carry the signal upward.')][i]);
});
init('readers',2,i=>{
 const t=i+1;
 show('readerN',t);
 draw('streams',5,3,328,[],2,null,t);
 show('streamNote',tr('يمكن أن يقرأ الموضع '+t+' من '+t+' مواضع بما فيها نفسه. عدد المواضع المحجوبة بعده '+(5-t)+'.','Position '+t+' can read '+t+' position'+(t===1?'':'s')+' including itself. It cannot see the '+(5-t)+' later positions.'));
});
function circuit(){
 const a=val('qScore'),b=val('oWrite'),scores=[a,1,0].map(Math.exp),total=scores.reduce((s,x)=>s+x,0);
 show('qNum',f(a,1));show('oNum',f(b,1));
 let sum=0;
 $('circuitRows').innerHTML='<div><strong>u</strong><strong>α</strong><strong>OV(x)</strong><strong>α × OV</strong></div>'+scores.map((s,i)=>{
  const w=s/total,v=[b,2,-1][i];sum+=w*v;
  return '<div><b>'+(i+1)+'</b><span style="--p:'+100*w+'%">'+f(w)+'</span><bdi>'+f(v,1)+'</bdi><bdi>'+f(w*v)+'</bdi></div>';
 }).join('');
 show('sumOut','1 + ('+f(sum)+') = '+f(1+sum));
}
bind('qScore',circuit);bind('oWrite',circuit);
$('resetQ').onclick=()=>{$('qScore').value=2;$('oWrite').value=0;circuit()};
function arrow(x,y,a,b,c){
 const angle=Math.atan2(b-y,a-x)*180/Math.PI;
 return line(x,y,a,b,c,4)+'<path fill="'+c+'" transform="translate('+a+' '+b+') rotate('+angle+')" d="M2 0L-14 -8V8Z"/>';
}
init('vectors',0,i=>{
 const [u,v]=[[1,0],[-1,0],[0,1]][i];
 const x=214+132*u,y=157-92*v;
 let out=txt(83,32,'A = [1, 0]',20,slate)+txt(279,32,'B = ['+u+', '+v+']',20,ink)+txt(461,32,'A + B',20,red);
 out+=line(48,157,501,157,mist,2)+line(82,48,82,199,mist,2);
 out+=arrow(82,157,214,157,slate)+arrow(214,157-(i===1?16:0),x,y-(i===1?16:0),ink);
 out+=i===1?circle(82,178,8,red):arrow(82,181,x,y+24,red);
 $('headsPlot').innerHTML=out;
 show('vecSum','[1, 0] + ['+u+', '+v+'] = ['+(1+u)+', '+v+']');
});
init('ks',2,i=>{
 const k=i+1;
 draw('pathNet',5,2,266,[1,k,5],2);show('kLabel','k = '+k);
 $('kNote').innerHTML='<bdi dir="ltr">1 → '+k+' → 5</bdi> · '+tr('مجموع القفزتين','Total distance')+' <bdi dir="ltr">'+i+' + '+(4-i)+' = 4</bdi>';
});
function ways(){
 const l=val('layers'),p=val('gap');let count=1;
 for(let i=1;i<l;i++)count=count*(p+i)/i;
 show('ways','C('+(p+l-1)+', '+(l-1)+') = '+count.toLocaleString('en-US'));show('layersVal',l);show('gapVal',p);
}
bind('layers',ways);bind('gap',ways);
let reader=3;
function mask(){
 let s='';
 for(const t of range(6)){
  s+=txt(87,43+t*44,t,22,t===reader?red:slate)+txt(85+t*57,38,t,22);
  for(const u of range(6)){
   const allowed=u<=t&&t-u<3;
   s+='<rect x="'+(60+57*u)+'" y="'+(16+t*44)+'" width="50" height="37" rx="6" fill="'+(allowed?t===reader?red:slate:mist)+'"/>';
   if(t===reader&&allowed)s+=circle(85+57*u,35+t*44,5,ink);
  }
 }
 $('mask').innerHTML=s;show('neighbors','N('+reader+') = { '+sources(1,reader).join(', ')+' }');
 const l=val('back'),n=Math.min(reader,1+2*l);
 show('backN','L = '+l);
 $('backCells').innerHTML=range(6).map(u=>'<b class="'+(u<=reader&&reader-u<n?'on':'')+'">'+u+'</b>').join('');
 show('backNote',tr('عدد مواضع الإدخال المتاحة للقارئ '+reader+' عبر هذا العمق هو '+n+'.','Reader '+reader+' can draw on '+n+' input position'+(n===1?'':'s')+' at this depth.'));
}
init('readAt',2,i=>{reader=i+1;mask()});bind('back',mask);
let mode=0,index=0,timer;
function spread(){
 const s=val('from'),d=val('depth'),rows=[Array.from({length:9},(_,t)=>t===s?[[t]]:[])];
 for(let l=1;l<=d;l++){
  const next=[[]];
  for(const t of range(8))next[t]=sources(mode,t,l).flatMap(u=>rows[l-1][u].map(path=>[...path,t]));
  rows.push(next);
 }
 const seen=range(8).filter(t=>rows[d][t].length),end=seen.at(-1),paths=rows[d][end];
 const path=paths[index%paths.length];
 draw('spread',8,4,356,path,mode,rows);
 show('fromN',s);show('depthN',d);show('seen',seen.length+' / 8');show('count',rows[d][8].length);
 $('route').innerHTML=(end===8?tr('وصلنا إلى الثامن','Eight is reachable'):tr('أبعد موضع متاح هو '+end,'Farthest reachable position is '+end))+' · <bdi dir="ltr">'+path.join(' → ')+'</bdi>';
 $('another').hidden=paths.length<2;
}
function stop(){
 clearInterval(timer);timer=null;show('play',tr('شغّل التتبّع ▷','Replay ▷'));
}
function restart(){stop();index=0;spread()}
init('patterns',0,i=>{mode=i;restart()});
bind('from',restart);bind('depth',restart);
$('another').onclick=()=>{stop();index++;spread()};
$('resetLab').onclick=()=>{mode=0;choose('patterns',0);$('from').value=1;$('depth').value=3;restart()};
$('play').onclick=()=>{
 if(timer){stop();return}
 if(paused){paused=false;motion()}
 const d=4;
 $('depth').value=0;restart();show('play',tr('توقّف هنا □','Stop here □'));
 timer=setInterval(()=>{$('depth').value=val('depth')+1;spread();if(val('depth')>=d)stop()},1100);
};
$('motion').onclick=()=>{paused=!paused;motion();if(paused)stop()};
const presets=[[6,3],[70,128],[8192,128]];
function cost(){
 const t=val('len'),w=val('width'),k=Math.min(t,w),a=t*(t+1)/2,b=k*t-k*(k-1)/2;
 choose('sizes',presets.findIndex(([x,y])=>x===t&&y===w));
 show('lenN',t);show('widthN',w);show('fullE',a.toLocaleString('en-US'));show('winE',b.toLocaleString('en-US'));
 $('barE').style.width=100*b/a+'%';
 show('saving',a===b?tr('تغطي النافذة النص بأكمله، فتتساوى الكلفتان من حيث عدد الروابط.','The window covers the entire text. The edge counts are identical.'):tr('نحذف من الروابط نسبة ','Fraction of edges removed ')+f(100*(1-b/a),3)+'%');
}
init('sizes',0,i=>{[$('len').value,$('width').value]=presets[i];cost()});
bind('len',cost);bind('width',cost);
const quiz=[
 [tr('درجة المفتاح الخامس هي الأعلى لدى القارئ الثالث. كم وزنه بعد القناع السببي؟','Key five scores highest for reader three. What is its weight after causal masking?'),['1','0','0.5'],1,tr('المستقبل محجوب قبل التطبيع.','Future positions are excluded before normalization.')],
 [tr('وزن مصدر 0.9 وكتابته صفر في مركبة. ما مساهمته المباشرة فيها؟','A source has weight 0.9 and writes zero in a coordinate. What does it contribute directly?'),['0','0.9','1'],0,tr('نضرب الوزن في الكتابة. قد يظل لهذا الوزن أثر في حصص الآخرين.','Multiply weight by write. That weight can still affect the other shares.')],
 [tr('كم مسار مواضع من الأول إلى الخامس عبر تحديثين كاملين؟','How many position paths connect one to five in two full updates?'),['2','4','5'],2,tr('كل موضع من الخمسة يصلح وسيطًا بما في ذلك الطرفان.','All five positions work as intermediates, including the endpoints.')],
 [tr('كم طبقة يحتاج السادس ليرى الأول بنافذة عرضها ثلاثة؟','How many layers until six can see one with a window of three?'),['2','3','5'],1,tr('نقطع مسافة خمسة بقفزات طولها اثنان ثم اثنان ثم واحد.','Cover a gap of five with jumps of two, two and one.')],
 [tr('أي القفزات تقطع المسافة من الأول إلى الثامن في القناع اللوغاريتمي؟','Which jumps take one to eight under the logarithmic mask?'),['3 + 4','1 + 6','4 + 1 + 2'],2,tr('كل قفزة موجبة يجب أن تكون قوة للعدد اثنين.','Each positive jump must be a power of two.')]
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
