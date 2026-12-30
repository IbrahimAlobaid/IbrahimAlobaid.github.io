'use strict';
const $=id=>document.getElementById(id), en=document.documentElement.lang==='en', tr=(ar,eng)=>en?eng:ar;
const ink='#172028',slate='#465967',steel='#a4b0b6',red='#ff4628',paper='#fafbf9',mist='#e2e7e9';
const rad=Math.PI/180, cos=Math.cos,sin=Math.sin;
const f=(x,n=3)=>(Math.abs(x)<.5*10**-n?0:x).toFixed(n);
const txt=(x,y,t,size=19,color=ink,w=600,anchor='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" text-anchor="'+anchor+'" font-weight="'+w+'">'+t+'</text>';
const line=(x,y,X,Y,c=steel,w=1,dash='none')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>';
const circle=(x,y,r,fill='none',c='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'"/>';
const point=(x,y,r,a)=>[x+r*cos(a),y-r*sin(a)];
function arrow(x,y,r,a,c,w=4){
 const [u,v]=point(x,y,r,a),l=w*3.8;
 return line(x,y,...point(x,y,r-l*.72,a),c,w)+'<polygon points="'+[[u,v],point(u,v,-l,a+.43),point(u,v,-l,a-.43)].map(p=>p.join(',')).join(' ')+'" fill="'+c+'"/>';
}
function scale(x,y,r,N){
 let s=circle(x,y,r,paper,steel,1.4)+line(x-r,y,x+r,y,mist)+line(x,y-r,x,y+r,mist);
 for(let i=0;i<N;i++){let a=i*2*Math.PI/N;s+=line(...point(x,y,r-((i%3)?4:9),a),...point(x,y,r,a),i%3?steel:slate,i%3?1:1.7)}
 return s
}
function rotate([x,y],a){return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]}
function dot(u,v){return u.reduce((sum,x,i)=>sum+x*v[i],0)}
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
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches, heroMode=paused?0:2, heroPos=0, last=0, elapsed=0, running=false, gapElapsed=0, turnTarget=0, turnAngle=0;
function dial(el,m,n,base){
 const x=164,y=170,r=129,a=m*20*rad,b=(n*20+base)*rad;
 const diff=Math.atan2(sin(b-a),cos(b-a));
 const sc=dot(rotate([1,0],a),rotate([1,0],b));
 let s=scale(x,y,r,72);
 const tip=point(x,y,61,a+diff);
 s+='<path d="M'+x+' '+y+' L'+point(x,y,61,a).join(' ')+' A61 61 0 0 '+(diff>0?0:1)+' '+tip.join(' ')+' Z" fill="#ff4628" fill-opacity=".16" stroke="'+red+'" stroke-width="1.6"/>';
 s+=arrow(x,y,114,a,ink,5)+arrow(x,y,114,b,red,4)+circle(x,y,6,paper,ink,3);
 s+=line(324,49,324,292,steel,1);
 const hero=el.id==='heroDial';
 const pos=t=>Number.isInteger(t)?t:t.toFixed(1);
 s+=circle(353,68,6,ink)+txt(371,75,hero?'Q  ·  hurt':'Q  ·  m = '+pos(m),21,ink,600,'start');
 s+=circle(353,111,6,red)+txt(371,118,hero?'K  ·  hits':'K  ·  n = '+pos(n),21,ink,600,'start');
 s+=line(348,143,514,143,steel)+txt(348,180,'Δ = '+Math.round(n-m),24,slate,600,'start')+txt(348,221,'Q′ · K′',18,slate,600,'start')+txt(346,268,f(sc),41,ink,700,'start');
 s+=txt(x,332,'∠ '+Math.round(Math.abs(diff/rad))+'°',19,slate);
 el.innerHTML=s;
}
function hero(){
 dial($('heroDial'),4+heroPos,1+heroPos,0);
}
buttons('heroModes',i=>{heroMode=i;if(i===2&&paused){paused=false;setMotion()}if(i!==2){heroPos=i?1000:0;hero()}});
choose('heroModes',heroMode);hero();
function sentence(s){
 $('sentence').innerHTML=['Alice','hits','Bob','who’s','hurt'].map((v,i)=>'<div><b>'+v+'</b><span>'+(i+s)+'</span></div>').join('');
 $('span').innerHTML='<path d="M162 5 V24 H486 V5" fill="none" stroke="'+slate+'" stroke-width="2"/>'+circle(162,5,4,red)+circle(486,5,4,ink)+txt(324,50,'3',20);
 $('delta').textContent='n − m = '+(1+s)+' − '+(4+s)+' = −3';
}
buttons('offsets',i=>sentence([0,10,1000][i]));choose('offsets',0);sentence(0);
bind('shift',s=>{
 $('shiftVal').textContent='+'+s;
 const mixed=cos((s+4)*20*rad)+cos((s+1)*20*rad);
 const labels=[tr('المحتوى','Content'),tr('الحدّان المختلطان','Mixed terms'),tr('الموضعان','Positions'),tr('المجموع','Sum')];
 $('compare').innerHTML=[1,mixed,.5,1.5+mixed].map((v,i)=>'<div><span>'+labels[i]+'</span><div class="track" dir="ltr"><i style="left:'+Math.min(50,50+14*v)+'%;width:'+Math.abs(v*14)+'%;background:'+(i===1?red:ink)+'"></i></div><bdi dir="ltr">'+f(v)+'</bdi></div>').join('');
});
function turn(t){
 const x=165,y=142,r=112,a=Math.atan2(4,3),b=t*rad+a,[u,v]=point(x,y,r,b),[p,q]=rotate([3,4],t*rad);
 $('turnPlot').innerHTML=scale(x,y,r,48)+line(x,y,...point(x,y,r,a),slate,2,'5 4')+line(u,y,u,v,red,1.8,'4 3')+line(x,v,u,v,red,1.8,'4 3')+arrow(x,y,r,b,ink,4)+circle(x,y,5,red)+txt(322,80,'φ = '+Math.round(t)+'°',25,ink,600,'start')+txt(322,129,'a′ = '+f(p,2),22,slate,600,'start')+txt(322,167,'b′ = '+f(q,2),22,slate,600,'start')+line(322,190,500,190,steel)+txt(322,224,'‖v′‖ = '+f(Math.hypot(p,q),1),22,ink,600,'start');
 $('rotOut').textContent='[3, 4]  →  ['+f(p,2)+', '+f(q,2)+']';
}
function angleUI(t){$('angleVal').textContent=t+'°';$('angle').value=t;choose('angles',[0,45,90,180].indexOf(t))}
bind('angle',v=>{turnTarget=turnAngle=v;angleUI(v);turn(v)});
buttons('angles',i=>{turnTarget=[0,45,90,180][i];angleUI(turnTarget);if(paused){turnAngle=turnTarget;turn(turnAngle)}});
let keyAngle=0,shift=0;
function lab(){
 const m=+$('m').value+shift,n=+$('n').value+shift,d=n-m;
 $('mNum').textContent=m;$('nNum').textContent=n;
 const q=rotate([1,0],m*20*rad),k=rotate(keyAngle?[0,1]:[1,0],n*20*rad),v=dot(q,k);
 dial($('labDial'),m,n,keyAngle);
 $('proofCalc').innerHTML='q′ = ['+q.map(x=>f(x)).join(', ')+']<br>k′ = ['+k.map(x=>f(x)).join(', ')+']<br>cos('+(keyAngle+d*20)+'°) ≈ '+f(v);
 $('labNote').innerHTML=tr('فرق الموضعين <bdi>'+d+'</bdi>، وزاوية المفتاح الأصلية <bdi>'+keyAngle+'°</bdi>. نحسب الدرجة قبل التحجيم.','Position offset '+d+'. The key starts at '+keyAngle+'°. The displayed score is unscaled.');
}
buttons('baseKey',i=>{keyAngle=90*i;lab()});buttons('moves',i=>{shift=[0,10,1000][i];lab()});
$('m').oninput=$('n').oninput=lab;
$('reset').onclick=()=>{shift=keyAngle=0;$('m').value=4;$('n').value=1;choose('moves',0);choose('baseKey',0);lab()};$('reset').click();
const speeds=[1,.1,.01,.001],meanCos=g=>speeds.reduce((a,b)=>a+cos(b*g),0)/4;
let curve=line(36,91,522,91,steel)+txt(15,26,'1',16)+txt(15,96,'0',16)+txt(15,169,'−1',16);
for(const t of [0,128,256,384,512])curve+=txt(36+486*t/512,190,t,16,slate);
curve+='<polyline fill="none" stroke="'+ink+'" stroke-width="1.6" points="'+Array.from({length:513},(_,i)=>(36+486*i/512)+','+(91-72*meanCos(i))).join(' ')+'"/>';
function freq(g){
 $('gapVal').textContent=g;$('gap').value=g;choose('gaps',[0,6,63,512].indexOf(g));
 $('clocks').innerHTML=speeds.map((w,i)=>{
 let x=70+133*i,y=71;
 return scale(x,y,53,24)+line(x,y,x+46,y,steel,2,'4 3')+arrow(x,y,47,w*g,ink,3.6)+circle(x,y,4,red)+circle(...point(x,y,53,g*w),4.5,red)+txt(x,149,'ω = '+w,17)+txt(x,175,f(g*w)+' rad',16,slate);
 }).join('');
 let x=36+486*g/512;
 $('curve').innerHTML=curve+line(x,12,x,166,red,1.7)+circle(x,91-72*meanCos(g),5.5,red);
 $('freqCap').innerHTML=tr('متوسط جيوب التمام عند هذه الإزاحة ','Mean cosine at this offset ')+ '<bdi dir="ltr">'+f(meanCos(g))+'</bdi>';
}
function toggleFreq(b){running=b;$('runFreq').textContent=running?tr('Ⅱ إيقاف','Ⅱ Pause'):tr('▶ تشغيل','▶ Play')}
buttons('gaps',i=>{toggleFreq(false);freq([0,6,63,512][i])});
bind('gap',x=>{toggleFreq(false);freq(x)});
$('runFreq').onclick=()=>{if(paused){paused=false;setMotion()}if(+$('gap').value===512)freq(0);toggleFreq(!running)};
function setMotion(){
 document.documentElement.classList.toggle('pause',paused);
 $('motion').textContent=paused?tr('▷ تشغيل الحركة','▷ Play motion'):tr('Ⅱ إيقاف الحركة','Ⅱ Pause motion');
 $('motion').setAttribute('aria-pressed',String(paused));
 if(paused){toggleFreq(false);turnAngle=turnTarget;turn(turnAngle)}
}
$('motion').onclick=()=>{paused=!paused;if(!paused&&heroMode!==2){heroMode=2;choose('heroModes',2)}setMotion()};
setMotion();
function animate(now){
 const dt=Math.min(70,now-last);last=now;
 if(!paused){
 if(heroMode===2&&scrollY<innerHeight){
 elapsed+=dt;
 if(elapsed>=33){heroPos=(heroPos+elapsed*.00115)%18;elapsed=0;hero()}
 }
 if(turnAngle!==turnTarget){
 let d=turnTarget-turnAngle;turnAngle+=Math.sign(d)*Math.min(dt*.15,Math.abs(d));if(Math.abs(d)<.01)turnAngle=turnTarget;
 turn(turnAngle);
 }
 if(running){gapElapsed+=dt;if(gapElapsed>=75){gapElapsed=0;const g=+$('gap').value+1;freq(g);if(g>=512)toggleFreq(false)}}
 }
 requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
function row(mode){
 const words=['Alice','hits','Bob','who’s','hurt'],offset=mode?1000:0;
 const q=rotate([1,0],(4+offset)*20*rad);
 const scores=words.map((_,j)=>dot(q,rotate([1,0],(j+offset)*20*rad))/Math.SQRT2);
 if(mode===2){scores.unshift(0);words.unshift('extra')}
 const denom=scores.reduce((a,x)=>a+Math.exp(x),0);
 const weights=scores.map(s=>Math.exp(s)/denom),j=words.indexOf('hits');
 $('rowWeights').innerHTML=words.map((w,i)=>'<div class="'+(i===j?'focusRow':'')+'"><span>'+w+'</span><div><i style="width:'+weights[i]*100+'%"></i></div><bdi>'+f(weights[i]*100,2)+'%</bdi></div>').join('');
 $('sHits').textContent=f(scores[j],4);$('aHits').textContent=f(weights[j]*100,2)+'%';
 $('rowNote').innerHTML=[tr('نقارن خمسة مفاتيح متاحة.','Five keys are visible.'),tr('نقلنا الجميع 1000 خانة من دون إضافة مفاتيح. لم تتغيّر الحصص.','All positions moved by 1,000 without adding keys. Every share stays the same.'),tr('أضفنا مفتاحًا صفريًا عند الموضع 999. بقيت درجة الفعل ثابتة وتقلّصت حصته.','A zero key at position 999 leaves the verb’s score intact but reduces its share.')][mode]+' <bdi>∑ exp(s) = '+f(denom)+'</bdi>';
}
buttons('contexts',row);choose('contexts',0);row(0);
const quiz=[
 [tr('نقلنا الموضعين من 4 و1 إلى 14 و11. ماذا يتغيّر مع ثبات المحتوى وسرعة 20°؟','We move positions 4 and 1 to 14 and 11. With fixed content and 20° steps, what changes?'),[tr('اتجاه السهمين فقط','The two directions only'),tr('الدرجة فقط','The score only'),tr('طول السهمين','The two lengths')],0,tr('دار الاثنان 200°، فبقيت الزاوية بينهما ثابتة.','Both rotate by 200°, preserving the angle between them.')],
 [tr('ما ناتج تدوير [3, 4] بزاوية 90° عكس عقارب الساعة؟','Rotate [3, 4] counterclockwise by 90°. Where does it land?'),['[4, 3]','[−4, 3]','[4, −3]'],1,tr('ربع دورة يحوّل الزوج [a, b] إلى [−b, a].','A quarter turn sends [a, b] to [−b, a].')],
 [tr('في رأس طوله 64، كم زاوية نحتاج عند تدوير جميع الأبعاد في موضع واحد؟','How many angles rotate all 64 coordinates at one position?'),['64','16','32'],2,tr('كل زاوية تخص زوجًا من المركبات.','One angle rotates each pair of coordinates.')],
 [tr('أضفنا مفتاحًا بدرجة صفر إلى صف ثابت. ماذا يحدث لوزن hits؟','We add a key with score zero to an otherwise fixed row. What happens to the weight of hits?'),[tr('يبقى ثابتًا','It stays fixed'),tr('ينخفض','It decreases'),tr('يزداد','It increases')],1,tr('يزداد مجموع الأسّيات بمقدار واحد ويبقى البسط ثابتًا.','The denominator grows by one while the numerator stays fixed.')],
 [tr('هل يكفي الدوران لإخفاء الكلمات اللاحقة أثناء التدريب؟','Does rotation alone hide later tokens during training?'),[tr('نعم، لأننا نعرف الاتجاه','Yes, since the direction is known'),tr('لا، نحتاج إلى قناع سببي','No, we need a causal mask')],1,tr('تعديل الدرجة لا يمنع القراءة من موضع محدد.','Changing a score does not forbid access to a position.')]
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
