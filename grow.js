// Курс росте: нові уроки з бібліотеки, робота над помилками, заліки модулів, побажання й урок на замовлення.
const Grow=(()=>{
const LS=Lessons,L=Logic,$=i=>document.getElementById(i),OKI='M5 13l5 5L19 7';let C,kind='',job=null;
const esc=s=>C.esc(s),ic=d=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,les=n=>`${n} ${L.pl(n,'урок','уроки','уроків')}`;
const head=t=>`<div class="lh"><button class="bk" data-s="back">${ic('M15 5l-7 7 7 7')}Назад</button><span class="mut">${t}</span></div>`;
const row=(h,t,s,on)=>`<button class="lk" data-s="go" data-h="${h}"><span>${esc(t)}${s?`<small>${esc(s)}</small>`:''}</span>${ic(on?OKI:'M9 5l7 7-7 7')}</button>`,link=u=>`<a class="lk" href="${esc(u[1])}" target="_blank" rel="noopener"><span>${esc(u[0])}</span>${ic('M7 17L17 7M9 7h8v8')}</a>`;
/* ---- бібліотека ---- */
const packs=()=>Object.entries(C.S.lib||{}).map(([id,x])=>({...x,id})).filter(p=>Array.isArray(p.ls)&&p.at&&!p.off).sort((a,b)=>a.at===b.at?a.id<b.id?-1:1:a.at<b.at?-1:1);
const load=()=>LS.extend(packs());
const fresh=()=>{const s=C.S.look.seen?.lib||'';return packs().filter(p=>p.id>s)};
function news(){const p=fresh();if(!p.length)return'';const n=p.reduce((a,x)=>a+x.ls.length,0),z=p.at(-1);return`<div class="note" data-g="note" style="display:grid;gap:12px"><div><h3>Нове в курсі: ${les(n)}</h3><p>${esc(z.why||z.t||'')}</p></div><button class="soft" id="nw" data-do="hash" data-id="new">Показати</button></div>`}
/* ---- робота над помилками ---- */
const due=()=>L.fixes(C.S,L.today()).slice(0,5);
function fixRow(){const n=due().length;return n?`<ul class="ls task"><li class="t" data-g="task" style="grid-template-columns:minmax(0,1fr) auto;padding-left:14px"><button class="go" id="o-fix" data-do="hash" data-id="fix"><b>Робота над помилками</b><small>${n} ${L.pl(n,'вправа вийшла','вправи вийшли','вправ вийшло')} не з першого разу. Спробуй ще</small></button><span class="min">${n*2} хв</span></li></ul>`:''}
const virt=(v,t,w,x,o)=>({id:v,vt:v,tr:v,nm:t,t,w,x,...o});
function fix(){const a=due();return a.length?virt('fix','Робота над помилками','Ці вправи вийшли не з першого разу. Зробиш одразу, і вони повернуться за кілька днів. Помилишся, і програма спитає завтра.',a.map(q=>({...LS.by[q.id].x[q.i],from:q.id,cid:q}))):null}
// залік: десять вправ із пройдених тем модуля, рахується перша спроба
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},CODE=/^(js|html|sql|bot)$/;
const pool=m=>Course.all(m).flatMap(id=>(LS.by[id].x||[]).map((x,i)=>({...x,from:id,ix:i})));
function exam(id){const m=Road.by[id],p=m?pool(m):[];if(p.length<8)return null;let c=mix(p.filter(x=>CODE.test(x.k))),e=mix(p.filter(x=>!CODE.test(x.k)));c=c.slice(0,Math.max(3,10-e.length));e=e.slice(0,10-c.length);return virt('exam','Залік: '+m.t,'Рахується перша спроба, підказок немає. Щоб скласти, треба 8 з 10.',[...e,...c],{m:id})}
const miss=x=>{const n=C.S.notes[x.from]||{};C.save('notes',x.from,{...n,d:n.d||L.today(),er:{...n.er,[x.ix]:(n.er?.[x.ix]||0)+1}})};
function won(l,i,first){const x=l.x[i];if(l.vt==='fix')C.save('cards',x.cid.c,L.grade(x.cid,first?1:0,L.today()));else if(!first)miss(x)}
function grade(l,ok,tries){const n=l.x.length,r=l.x.filter((_,i)=>ok[i]&&!tries[i]).length,good=r>=Math.ceil(n*.8),o=C.S.road[l.m]||{};l.x.forEach((x,i)=>{if(!ok[i])miss(x)});C.save('road',l.m,{...o,ex:{d:L.today(),r,n,ok:good||!!o.ex?.ok}});return{r,n,good}}
/* ---- екран «Нове» ---- */
const wishes=()=>Object.entries(C.S.mine).filter(([,x])=>x.k==='wish'&&!x.del).map(([id,x])=>({id,...x})).sort((a,b)=>(b.n||0)-(a.n||0));
function fnew(){const p=packs().reverse(),m=L.passed(C.S),w=wishes();
 $('les').innerHTML=`${head('Нове')}<h1 class="lt" id="lt" tabindex="-1">Що нового в курсі</h1><p class="why">${Store.cloud?'Сюди приходять нові уроки: з твоїх помилок, побажань і наступних тем.':'Нові уроки приходять у версію з ментором. Сюди їх можна перенести копією.'}</p>${Store.cloud&&packs().length&&L.add(packs().at(-1).at,10)<L.today()?'<div class="note" data-g="note"><h3>Час на нові уроки</h3><p>Останні прийшли понад 10 днів тому. Напиши Claude в чаті: «поповни курс».</p></div>':''}
 ${Store.cloud?`<form class="ex" id="gw"><label class="nt" style="font-weight:600">Чого навчити далі?<textarea id="gwt" rows="2" maxlength="300" placeholder="Наприклад: як працює лідар, або що було на занятті"></textarea></label><div class="row"><button class="btn" name="a">Скласти зараз</button><button class="soft" type="button" data-s="wish">У наступне поповнення</button></div></form>${w.length?`<div class="blk"><h2>Твої побажання</h2>${w.slice(0,8).map(x=>x.ls?.length&&LS.by[x.ls[0]]?row('l/'+x.ls[0],x.t,'готово'):`<p class="note">${esc(x.t)}<br><span class="mut sm">${x.ans?esc(x.ans):'чекає на поповнення'}</span></p>`).join('')}</div>`:''}`:''}
 ${p.map(q=>`<div class="blk"><div><h2>${esc(q.t)}</h2><p class="mut">${L.nice(q.at)}, ${les(q.ls.length)}. ${esc(q.why||'')}</p></div>${q.ls.filter(l=>LS.by[l.id]).slice(0,12).map(l=>row('l/'+l.id,l.t,C.num(LS.by[l.id]),m.has(l.id))).join('')}${q.ls.length>12?`<p class="mut">І ще ${q.ls.length-12}. Усі є в «Курсі».</p>`:''}${q.src?.length?`<details class="qa"><summary>Звірено з джерелами: ${q.src.length}</summary>${q.src.filter(u=>/^https:\/\//.test(u[1])).map(link).join('')}</details>`:''}</div>`).join('')||'<p class="note">Перше поповнення ще попереду.</p>'}`;
 const z=packs().at(-1);if(z&&(C.S.look.seen?.lib||'')<z.id)C.save('look','seen',{...C.S.look.seen,lib:z.id})}
/* ---- урок на замовлення: складає Claude в цій же програмі ---- */
const PR=(t,slow)=>`${Know.ASK(t)}
Додай поле "src": [["назва джерела","https://адреса"]] з 1–3 сторінками, на які спирався. Адрес не вигадуй: лише ті, які справді знайшов.
Вимоги: факти правильні й перевірені; кожна вправа має рівно одну правильну відповідь; у "type" перелічи всі розумні варіанти відповіді; у "js" і "html" заготовка не проходить перевірки, а розв’язок проходить усі; перевірки лише на те, що сказано в завданні; у "js" немає document, у "html" є.
Приклади бери зі складу, роботів, коробок, деталей. Терміни лишай англійською й пояснюй при першій появі.${slow?'\nУчень не встиг цю тему на занятті. Іди повільно, з самого початку, маленькими кроками: 5–6 пояснень, 4 вправи від дуже легкої до середньої.':''}
Відповідь: лише JSON.`;
const ERR={rate_limited:'Ліміт Claude на зараз вичерпано. Збережи тему в побажання або спробуй пізніше.',not_granted:'Claude не дозволили відповідати. Закрий програму, відкрий і дозволь.',refused:'Про це урок не склався. Спробуй іншу тему.'};
const nextT=()=>Road.L.filter(m=>m.y==='2027').flatMap(m=>m.tp.map((t,i)=>[m,t,i])).filter(([m,,i])=>!Course.topic(m,i).length).slice(0,3).map(([m,t])=>`${m.t}: ${t}`);
function same(q){const w=q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(x=>x.length>2).map(x=>x.slice(0,Math.max(4,x.length-2)));if(!w.length)return'';const h=(...a)=>{const s=a.join(' ').toLowerCase();return w.filter(x=>s.includes(x)).length},r=[...Object.values(LS.by).map(l=>[h(l.t,l.w||'',...(l.p||[]))+h(l.t),'l/'+l.id,l.t,C.num(l)]),...Tech.L.map(x=>[h(x.t,x.w,x.s)+h(x.t),'t/'+x.id,x.t,'Довідник'])].filter(x=>x[0]>=w.length).sort((a,b)=>b[0]-a[0]).slice(0,4);return r.length?`<h2>Уже є в програмі</h2>${r.map(x=>row(x[1],x[2],x[3])).join('')}`:''}
function make(t){if(!Store.cloud)return location.replace('#add/lesson');t=t||'';const s=nextT();
 $('les').innerHTML=`${head('Урок на замовлення')}<h1 class="lt" id="lt" tabindex="-1">Склади мені урок</h1><p class="why">Щось не встиг на курсі або стало цікаво? Напиши тему. Claude знайде джерела й складе урок під твій рівень, а програма сама перевірить вправи.</p>
 <form class="ex" id="gm"><label class="nt" style="font-weight:600">Тема<textarea id="gt" rows="2" maxlength="200" placeholder="Наприклад: position absolute">${esc(t)}</textarea></label><div class="chips" id="gc">${s.map(x=>`<button type="button" data-s="pickt" data-t="${esc(x)}">${esc(x)}</button>`).join('')}</div>
 <label class="ckl"><input type="checkbox" id="gs"><span>Не встиг на занятті: повільно, з нуля</span></label><button class="btn wide" id="gb">Скласти урок</button><div class="res" id="gr" role="status"></div></form><div class="blk" id="ge">${same(t)}</div>`}
// відповідь перевіряємо тими ж засобами, що й вправи: зламане один раз просимо виправити, решту прибираємо
async function build(topic,slow,say,sig){const ask=await claude.use('sample');if(!ask)throw{code:'not_granted'};let web=false;try{web=!!(await ask.limits()).webSearch}catch{}
 const p=PR(topic,slow),o={cache:false,signal:sig,modelTier:'complex',onText:({text})=>text.length>40&&say(`Пишу урок: ${Math.round(text.length/100)*100} знаків…`)};say(web?'Шукаю джерела…':'Обдумую тему…');
 const r=await ask(p,web?{...o,webSearch:true}:o);let l;try{l=Know.pack(r.text)}catch{throw new Error('Claude відповів не уроком. Спробуй ще раз або напиши тему інакше.')}const src=[...(l.src||[]),...(r.sources||[]).map(s=>[String(s.title||s.url).slice(0,90),s.url])].filter((u,i,a)=>/^https:\/\//.test(u[1])&&a.findIndex(z=>z[1]===u[1])===i).slice(0,4);
 say('Перевіряю вправи…');let bad=await Know.proof(l);
 if(bad.length||l.x.length<2){say('Виправляю вправи…');try{const r2=await ask([{role:'user',content:p},{role:'assistant',content:r.text},{role:'user',content:`Програма запустила вправи й знайшла помилки:\n${bad.join('\n')||'вправ замало'}\nВиправ їх і поверни весь урок знову, лише JSON.`}],{...o,onText:undefined});const l2=Know.pack(r2.text);await Know.proof(l2);if(l2.x.length>l.x.length)l=l2}catch(e){if(e?.code==='cancelled')throw e}}
 if(!l.x.length&&!l.p.length)throw new Error('Урок вийшов порожній. Спробуй ще раз, іншими словами.');l.src=web?src:[];l.ck=L.today();l.ai=web?1:2;return l}
async function start(){const t=$('gt').value.trim();if(!t)return $('gt').focus();if(job)return;const slow=$('gs').checked,ctl=new AbortController(),r=()=>$('gr'),say=x=>{if(r())r().innerHTML=`<p class="mut dt">${esc(x)}</p>`};job=ctl;$('gb').disabled=true;document.activeElement?.blur();
 try{const l=await build(t,slow,say,ctl.signal),id='u'+Date.now().toString(36);C.save('mine',id,{k:'les',les:l,at:L.today(),n:Date.now()});C.mine();if(r())r().innerHTML=`<p class="y">Урок «${esc(l.t)}» готовий: ${l.x.length} ${L.pl(l.x.length,'вправа','вправи','вправ')}, усі перевірено.</p><button type="button" class="btn" data-s="go" data-h="l/${id}">Відкрити урок</button>`;else C.toast(`Урок «${l.t}» готовий: «Курс», «Мої уроки»`)}
 catch(e){if(r())r().innerHTML=`<p class="n">${esc(ERR[e?.code]||(e instanceof Error&&!e.code?e.message:'Не вийшло. Перевір інтернет і спробуй ще раз.'))}</p>`}
 job=null;if($('gb'))$('gb').disabled=false}
function wish(){const t=$('gwt').value.trim();if(!t)return $('gwt').focus();C.save('mine','w'+Date.now().toString(36),{k:'wish',t,at:L.today(),n:Date.now()});C.toast('Записано. Урок прийде з наступним поповненням.');fnew()}
/* ---- події ---- */
const ACT={back(){C.back()},go(b){const h=b.dataset.h;h.startsWith('t/')||kind==='new'?C.out(h):location.replace('#'+h)},wish,pickt(b){$('gt').value=b.dataset.t;$('ge').innerHTML=same(b.dataset.t)}};let tm=0;
function init(c){C=c;const E=$('les');E.addEventListener('click',e=>{if(!kind)return;const b=e.target.closest('[data-s]');if(b&&!b.disabled)ACT[b.dataset.s]?.(b)});
 E.addEventListener('submit',e=>{if(!kind)return;e.preventDefault();if(e.target.id==='gw'){const t=$('gwt').value.trim();if(!t)return $('gwt').focus();C.out('make/'+encodeURIComponent(t.replace(/\//g,' ')))}else start()});
 E.addEventListener('input',e=>{if(!kind||e.target.id!=='gt')return;clearTimeout(tm);tm=setTimeout(()=>{if($('ge'))$('ge').innerHTML=same($('gt').value)},400)})}
function show(k,a){kind=k;$('les').hidden=false;k==='new'?fnew():make(a);$('lt')?.focus({preventScroll:true})}
function close(){kind='';$('les').hidden=true;$('les').innerHTML=''}
return{init,show,close,load,packs,news,fixRow,fix,exam,pool,won,grade,make,build,PR}})();
