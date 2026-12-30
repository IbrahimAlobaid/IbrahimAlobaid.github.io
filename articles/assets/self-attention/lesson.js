const english = document.documentElement.lang === 'en';
document.querySelector('.language').addEventListener('click', function () {
 this.hash = location.hash;
});
const $=id=>document.getElementById(id), all=(q,root=document)=>[...root.querySelectorAll(q)];
const ink='#172028',sub='#465967',paper='#fafbf9',red='#ff4628',wire='#a4b0b6';
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,labTimer,decTimer;
const fmt=(x,n=2)=>Number(x.toFixed(n)).toString(),pct=x=>(100*x).toFixed(2)+'%';
const txt=(x,y,t,size=18,color=ink,w=600)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" text-anchor="middle" font-weight="'+w+'">'+t+'</text>';
const rect=(x,y,w,h,fill=paper,stroke=ink,r=9)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/>';
const path=(d,c=wire,w=1.5)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const moving=(d,c,offset=0,r=4,dur=2.7)=>'<circle r="'+r+'" fill="'+c+'"><animateMotion dur="'+dur+'s" repeatCount="indefinite" begin="-'+offset+'s" path="'+d+'"/></circle>';
function motion(){
 document.documentElement.classList.toggle('pause',paused);
 $('motion').innerHTML=paused?(english ? "▷ Play motion" : '▷ تشغيل الحركة'):(english ? "Ⅱ Pause motion" : 'Ⅱ إيقاف الحركة');$('motion').setAttribute('aria-pressed',String(paused));
 all('svg').forEach(s=>paused?s.pauseAnimations():s.unpauseAnimations());
 if(paused){stopLab();stopDec()}
}
$('motion').onclick=()=>{paused=!paused;motion()};
const pick=(id,i)=>all('button',$(id)).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
function group(id,labels,fn,start=0){
 if(labels)$(id).innerHTML=labels.map(l=>'<button>'+l+'</button>').join('');
 all('button',$(id)).forEach((b,i)=>b.onclick=()=>{pick(id,i);fn(i)});
 pick(id,start);fn(start);
}
let secs=all('section');
$('toc').innerHTML=secs.map((s,i)=>'<a href="#'+s.id+'"><bdi>0'+(i+1)+'</bdi>'+s.dataset.title+'</a>').join('');
function scrollUpdate(){
 let n=0;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<innerHeight*.35)n=i});
 all('#toc a').forEach((a,i)=>a.classList.toggle('active',i===n));
 $('progress').style.width=100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+'%';
}
addEventListener('scroll',scrollUpdate,{passive:true});addEventListener('resize',scrollUpdate);scrollUpdate();
group('phrases',null,i=>{
 let s='',a=i!==2,b=i!==1;
 for(let k=0;k<11;k++){
 let x=40+k*46,c=k===1&&a||k===10&&b?red:k===7?ink:wire;
 s+=dot(x,307,k===7?6:4,c);
 }
 s+=path('M40 307H500','#a4b0b6',.7);
 for(let [j,label,x,w,on] of [[0,'the animal',94,152,a],[1,'street',270,116,false],[2,'tired',446,124,b]]){
 let col=on?ink:'#a4b0b6',d='M'+x+' 222 C'+x+' 151 270 190 270 102';
 s+=path(d,on?ink:'#c8d0d5',on?2.3:1.6);
 if(on){
 for(let f of [-1,1])s+=path('M'+(x+f*10)+' 222 C'+(x+f*10)+' 152 '+(270+f*15)+' 190 '+(270+f*15)+' 98','#9baab3',1)
 s+=moving(d,red,j*.55,5,2.4)+moving(d,red,j*.55+1.2,3,2.4);
 }
 s+=rect(x-w/2,222,w,52,on?ink:paper,col,9)+txt(x,255,label,22,on?paper:sub)+dot(x,222,4,on?red:wire);
 }
 s+=dot(270,68,56,'#e2e7e9')+dot(270,68,48,ink)+txt(270,84,'it',48,paper,700)+dot(270,116,6,red);
 s+=txt(92,75,'HEAD 01',14,a?ink:wire)+txt(448,75,'HEAD 02',14,b?ink:wire);
 for(let [x,on] of [[92,a],[448,b]])s+=path('M'+(x-28)+' 89h56',on?red:wire,2);
 $('flow').innerHTML=s;
 $('meaningText').innerHTML=[(english ? "Select a head to trace its contribution to the pronoun. The two paths bring in the animal and its condition." : 'اختر رأسًا لترى ما ينقله إلى الضمير. يجمع الموضع هنا إشارة عن الحيوان وأخرى عن التعب.'),(english ? "One head focuses on <bdi>the animal</bdi>, even though <bdi>street</bdi> is closer to the pronoun." : 'يركّز رأس على <bdi>the animal</bdi>، مع أن <bdi>street</bdi> أقرب إلى الضمير.'),(english ? "Another head focuses on <bdi>tired</bdi>, which comes after the pronoun. The encoder can read the full sentence." : 'يركّز رأس آخر على <bdi>tired</bdi> التي تأتي بعد الضمير. يستطيع المُرمّز قراءة الجملة كاملة.')][i];
});
const words=['animal','street','it','tired'],emb=[[.7,.1,-.5,.4,.3,-.6],[-.2,.9,.3,-.6,.1,.4],[.4,-.7,.5,.1,-.9,.2],[.2,-.4,.8,-.4,.5,.4]];
group('tokens',words,i=>{
 $('tokenid').textContent=[327,516,42,903][i];
 $('vec').innerHTML=emb[i].map((x,j)=>'<span class="pop" style="animation-delay:'+j*.05+'s;background:rgba(23,32,40,'+(.09+Math.abs(x)*.85)+');color:'+(Math.abs(x)>.45?'white':ink)+'">'+x+'</span>').join('');
 $('vecText').innerHTML=(english ? "This is the row for <bdi>" : 'هذا صف <bdi>')+words[i]+(english ? "</bdi> in a toy vocabulary. The ID locates a vector in the table. Its size tells us nothing about meaning." : '</bdi> في قاموس افتراضي. رقم الصف عنوان لاسترجاع المتجه ولا يقيس معنى الكلمة.');
},2);
const names=['Thinking','Machines'],mat=[[[8,8],[0,12]],[[8,6],[4,8]],[[2,0],[0,2]]];
$('weights').innerHTML=mat.map((m,i)=>'<div>W<sub>'+'QKV'[i]+'</sub><span>'+m[0].join(' ')+'<br>'+m[1].join(' ')+'</span></div>').join('');
group('pick',names,i=>{
 let s=rect(185,15,170,47,ink)+txt(270,46,'x'+(i?'₂':'₁')+' = '+(i?'[0, 1]':'[1, 0]'),22,paper);
 mat.forEach((m,j)=>{
 let x=90+180*j,d='M270 62 C270 100 '+x+' 72 '+x+' 126';
 s+=path(d,sub,2)+moving(d,red,j*.38,5,1.9)+rect(x-34,126,68,37)+txt(x,151,'W'+'QKV'[j],19)+path('M'+x+' 163v24',sub,2)+dot(x,187,4,red)+txt(x,218,'qkv'[j]+' = ['+m[i].join(', ')+']',21);
 });
 $('split').innerHTML=(english ? "<svg viewBox=\"0 0 540 235\" role=\"img\" aria-label=\"Projections for " : '<svg viewBox="0 0 540 235" role="img" aria-label="إسقاطات ')+names[i]+'">'+s+'</svg>';if(paused)$('split').firstChild.pauseAnimations();
});
const softmax=arr=>{const es=arr.map(x=>Math.exp(x-Math.max(...arr))),sum=es.reduce((a,b)=>a+b);return es.map(e=>e/sum)};
let step=0;
function calc(){
 let k=+$('k').value,v=+$('v').value,d=[112,8*k+64],scaled=d.map(x=>x/8),a=softmax(scaled),y=[2*a[0]+v*a[1],2*a[1]];
 $('kk').textContent=k.toFixed(1);$('vv').textContent=v.toFixed(1);$('weight').textContent=pct(a[1]);$('answer').textContent='['+y.map(x=>x.toFixed(3)).join(', ')+']';
 $('calc').innerHTML=names.map((name,j)=>{
 let val=[[2,0],[v,2]][j],expr=[
 '8 × '+(j?k:8)+' + 8 × '+(j?8:6)+' = '+fmt(d[j]),
 fmt(d[j])+' ÷ 8 = '+fmt(scaled[j]),
 'α'+(j?'₂':'₁')+' = '+pct(a[j]),
 fmt(a[j],3)+' × ['+val.join(', ')+'] ≈ ['+val.map(x=>fmt(x*a[j],3)).join(', ')+']'][step];
 return '<div class="calcRow"><strong>'+name+'</strong><div><span>'+expr+'</span><div><i style="width:'+100*(step<2?d[j]/144:a[j])+'%"></i></div></div></div>'
 }).join('');
 $('explain').innerHTML=[(english ? "One query, two keys. Compare <bdi>Thinking</bdi> first with itself, then with the other word." : 'استعلام واحد ومفتاحان. نقارن <bdi>Thinking</bdi> بنفسها أولًا، ثم بالكلمة الثانية.'),(english ? "Divide both scores by 8. Their order stays the same, but the gap shrinks." : 'نقسم الدرجتين على 8. تبقى رتبتهما كما هي، لكن الفرق بينهما يصغر.'),(english ? "Apply softmax to both scores together. Their shares add up to 100%." : 'نطبّق <bdi>Softmax</bdi> على الدرجتين معًا. مجموع الحصتين يساوي 100٪.'),(english ? "Scale each value by its share, then add the two vectors. Bar length represents weight, independent of vector size." : 'نضرب كل قيمة في حصتها ثم نجمع المتجهين. يمثّل طول الشريط الوزن، لا حجم المتجه.')][step];
 $('take').innerHTML=k===4&&v===0?(english ? "These weights match the article after rounding. Change only the value and watch the output." : 'تطابق الأوزان هنا رسم المقالة بعد التقريب. غيّر القيمة وحدها وراقب الخرج.'):k===4?(english ? "The output changed. The second word still gets 11.92% because its key stayed fixed." : 'تغيّر الخرج وبقي وزن الكلمة الثانية 11.92٪ لأن المفتاح ثابت.'):(k===6?(english ? "The scores are equal. Each source gets half the weight." : 'تساوت الدرجتان. يأخذ كل مصدر نصف الوزن.'):(k>6?(english ? "The second word now has more weight than the first." : 'أصبح وزن الكلمة الثانية أعلى من الأولى.'):(english ? "The first word has more weight. Set the key entry to 6 to tie the scores." : 'للكلمة الأولى وزن أكبر. اضبط المفتاح على 6 لمعادلة الدرجتين.')));
 $('back').disabled=step===0;$('forward').disabled=step===3;pick('steps',step);
}
function stopLab(){clearInterval(labTimer);labTimer=null;$('auto').textContent=(english ? "▶ Play steps" : '▶ تشغيل الخطوات')}
function toStep(i){stopLab();step=i;calc()}
group('steps',null,toStep);$('back').onclick=()=>toStep(step-1);$('forward').onclick=()=>toStep(step+1);
$('reset').onclick=()=>{$('k').value=4;$('v').value=0;toStep(0)};
$('auto').onclick=()=>{if(labTimer)return stopLab();step=0;calc();$('auto').textContent=(english ? "Ⅱ Pause" : 'Ⅱ إيقاف مؤقت');labTimer=setInterval(()=>{step++;calc();$('calc').animate?.([{opacity:.5},{opacity:1}],{duration:paused?0:450});if(step===3)stopLab()},2600)};
$('k').oninput=()=>toStep(2);$('v').oninput=()=>toStep(3);
let selected=1,masked=false;
function grid(){
 let h='<span>Q ↓ &nbsp; K →</span><span>Thinking</span><span>Machines</span>';
 [[112,96],[72,96]].forEach((row,i)=>{
 h+='<span>'+names[i]+'</span>';let probs=softmax(row.map((s,j)=>masked&&j>i?-Infinity:s/8));
 probs.forEach((a,j)=>{let n=i*2+j,hide=masked&&j>i;
 h+='<button aria-pressed="'+(selected===n)+'" aria-label="'+names[i]+(english ? " from " : ' من ')+names[j]+' '+pct(a)+'" style="background:rgba(23,32,40,'+(.06+.93*a)+');color:'+(a>.55?paper:ink)+'">'+(hide?'× &nbsp; 0%':pct(a))+'</button>';
 if(n===selected)$('gridNote').innerHTML=hide?(english ? "Blocked cell. <bdi>Thinking</bdi> cannot see <bdi>Machines</bdi> during causal generation." : 'الخانة المحجوبة. لا تستطيع <bdi>Thinking</bdi> رؤية <bdi>Machines</bdi> عند التوليد.'):(english ? "Query from <bdi>" : 'استعلام <bdi>')+names[i]+(english ? "</bdi> with key from <bdi>" : '</bdi> مع مفتاح <bdi>')+names[j]+(english ? "</bdi>. Scaled score <bdi>" : '</bdi>. الدرجة <bdi>')+row[j]+' ÷ 8 = '+row[j]/8+(english ? "</bdi>. Normalized share <bdi>" : '</bdi>، والحصة بعد التطبيع <bdi>')+pct(a)+'</bdi>.';
 });
 });
 $('grid').innerHTML=h;all('button',$('grid')).forEach((b,n)=>b.onclick=()=>{selected=n;grid();all('button',$('grid'))[n].focus({preventScroll:true})});
}
group('mask',null,i=>{masked=!!i;selected=1;grid()});
function bind(id,fn){$(id).oninput=()=>fn(+$(id).value);$(id).oninput()}
bind('len',n=>{let l=2**n;$('lenNum').textContent=l.toLocaleString('en-US');$('cost').innerHTML='<bdi>'+(l*l).toLocaleString('en-US')+(english ? "</bdi> cells require <bdi>" : '</bdi> خانة تتطلّب <bdi>')+fmt(l*l/524288,5)+(english ? " MiB</bdi> of memory." : ' MiB</bdi> من الذاكرة.')});
let h='';
for(let j=0;j<8;j++){
 let x=39+j*66,d='M270 38 C270 80 '+x+' 53 '+x+' 102',dd='M'+x+' 142V174';
 h+=path(d,sub,1.5)+moving(d,red,j*.24,3.8,2.1)+rect(x-26,102,52,40,j<2?ink:paper)+txt(x,129,'H'+(j+1),18,j<2?paper:ink)+path(dd)+moving(dd,red,j*.19,3,1.65)+rect(x-30,174,60,30,j<2?ink:'#e2e7e9','none',3)+txt(x,195,'64',16,j<2?paper:ink);
}
$('heads').innerHTML=h+rect(188,3,164,37,ink)+txt(270,29,'X   ·   512',21,paper)+path('M270 204V242',ink,2)+moving('M270 204V242',red,0,4,1.4)+rect(162,242,216,39,ink)+txt(270,268,'× Wₒ   →   512',21,paper);
bind('pos',n=>{
 let s='',out=[];
 for(let [i,m,c] of [[0,47,ink],[64,129,red]]){
 let f=x=>Math.sin(x/10000**(2*i/512)),d='';
 for(let j=0;j<=620;j++)d+=(j?'L':'M')+(15+510*j/620)+' '+(m-28*f(j/20))+' ';
 s+=path('M15 '+m+'H525','#cdd5d9',1)+path(d,c,2.7)+dot(15+510*n/31,m-28*f(n),6,c);
 out.push('sin('+n+(i?' / 10':'')+') = '+f(n).toFixed(3));
 }
 $('waves').innerHTML=path('M'+(15+510*n/31)+' 3v168',wire,1.4)+s;$('posNum').textContent=n;$('posText').textContent=out.join('   ·   ');
});
const voc=['a','am','I','thanks','student','&lt;eos&gt;'],probs=[[10,4,73,6,5,2],[5,80,3,2,7,3],[74,4,3,2,14,3],[3,4,3,1,87,2],[2,1,2,1,4,90]],targets=probs.map(row=>row.indexOf(Math.max(...row)));
let t=0;
$('vocab').innerHTML=voc.map(x=>'<div><span></span><i></i><strong>'+x+'</strong></div>').join('');
function showDec(){
 $('frame').textContent=(t+1)+' / 5';$('prefix').innerHTML='&lt;bos&gt; '+targets.slice(0,t).map(x=>voc[x]).join(' ');
 all('#vocab div').forEach((el,i)=>{el.querySelector('span').textContent=probs[t][i]+'%';let bar=el.querySelector('i');bar.style.height=probs[t][i]*.94+'px';bar.classList.toggle('win',i===targets[t])});
 $('chosen').innerHTML=t===4?(english ? "The end token completes the translation <bdi>I am a student</bdi>." : 'ظهر رمز النهاية. اكتملت الترجمة <bdi>I am a student</bdi>.'):(english ? "Choose <bdi>" : 'نختار <bdi>')+voc[targets[t]]+(english ? "</bdi> and append it to the next input. Translation so far — <bdi>" : '</bdi>، ثم نضيفها إلى المدخل في الخطوة التالية. الناتج حتى الآن <bdi>')+targets.slice(0,t+1).map(x=>voc[x]).join(' ')+'</bdi>.';
 $('next').disabled=t===4;
}
function stopDec(){clearInterval(decTimer);decTimer=null;$('run').textContent=(english ? "▶ Play translation" : '▶ تشغيل الترجمة')}
$('run').onclick=()=>{if(decTimer)return stopDec();if(t===4)t=0;showDec();$('run').textContent=(english ? "Ⅱ Pause" : 'Ⅱ إيقاف مؤقت');decTimer=setInterval(()=>{t++;showDec();if(t===4)stopDec()},2400)};
$('next').onclick=()=>{stopDec();t++;showDec()};$('restart').onclick=()=>{stopDec();t=0;showDec()};showDec();
bind('prob',p=>{$('probNum').textContent=p+'%';$('loss').textContent='−ln('+(p/100).toFixed(2)+') = '+Math.abs(-Math.log(p/100)).toFixed(3)});
let questions=[
 [(english ? "If only the value of Machines changes, what changes in the head?" : 'إذا تغيّرت قيمة Machines وحدها، فما الذي يتغيّر في الرأس؟'),[(english ? "Only the weights" : 'الأوزان وحدها'),(english ? "The output vector changes while the weights stay fixed" : 'متجه الخرج مع بقاء الأوزان ثابتة'),(english ? "All the keys" : 'جميع المفاتيح')],1,(english ? "Queries and keys determine the weights. Values enter the weighted sum." : 'يحدّد الاستعلام والمفتاح الأوزان، ثمّ تشارك القيمة في المجموع الموزون.')],
 [(english ? "If the scores are equal before normalization, what share does Thinking get in full attention?" : 'إذا ساوينا الدرجتين قبل التطبيع، فكم تأخذ Thinking في الانتباه الكامل؟'),['50%','88%','100%'],0,(english ? "The two sources have equal exponentials, so each gets half." : 'تتساوى القيم الأسّية لمصدرين متساويين، فيحصل كل منهما على النصف.')],
 [(english ? "Can it read tired in a causally masked layer?" : 'هل يستطيع it أن يقرأ tired في طبقة ذات قناع سببي؟'),[(english ? "Yes, because the words are related" : 'نعم، لأن الكلمتين مرتبطتان'),(english ? "Yes, but only in the second head" : 'نعم، في الرأس الثاني فقط'),(english ? "No, because tired comes later" : 'لا، لأنها في موضع لاحق')],2,(english ? "A bidirectional encoder allows this. A causal mask blocks later positions in every head." : 'يسمح المُرمّز ثنائي الاتجاه بذلك، ويحجب القناع السببي جميع المواضع اللاحقة في كل رأس.')],
 [(english ? "When generating the English translation, where do cross-attention keys and values come from?" : 'في الانتباه المتقاطع عند إنتاج الترجمة الإنجليزية، من أين تأتي المفاتيح والقيم؟'),[(english ? "Representations of the French source" : 'من تمثيلات المصدر الفرنسي'),(english ? "Future English words" : 'من الكلمات الإنجليزية اللاحقة'),(english ? "The vocabulary probability distribution" : 'من توزيع احتمالات المفردات')],0,(english ? "The decoder supplies the query. The encoder output provides the inputs for keys and values." : 'مفكّك الترميز يوفّر الاستعلام، ويُشتق المفتاح والقيمة من خرج المُرمّز.')]
];
let answers=[];
questions.forEach(([q,choices,correct,why],i)=>{
 let el=document.createElement('div');el.className='question';el.innerHTML='<strong>'+(i+1)+' · '+q+'</strong>'+choices.map(c=>'<button aria-pressed="false">'+c+'</button>').join('')+'<div role="status"></div>';
 all('button',el).forEach((b,j)=>b.onclick=()=>{
 answers[i]=correct===j;all('button',el).forEach((x,m)=>{x.setAttribute('aria-pressed',String(m===j));x.classList.toggle('correct',m===j&&answers[i])});
 el.lastChild.innerHTML='<div class="stepnote">'+(answers[i]?(english ? "Correct. " : 'صحيح. '):(english ? "Try again. " : 'جرّب مرة أخرى. '))+why+'</div>';
 $('score').textContent=(english ? "Correct answers — " : 'الإجابات الصحيحة ')+answers.filter(Boolean).length+(english ? " out of 4" : ' من 4')+(answers.filter(Boolean).length===4?(english ? " · Quiz complete." : ' · أتممت الاختبار.'):'');
 });$('quiz').append(el);
});
motion();
