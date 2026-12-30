// Екран уроку, повторення карток і звіт. Малює в #les; дані та збереження дає index.html через Study.init.
const Study=(()=>{
const LS=Lessons,R=Runner,L=Logic,$=i=>document.getElementById(i),TODAY=()=>L.today();
let C,kind='',l=null,st=null,tm=0,tries={},dirty=0,stop=null,halt=null;
const esc=s=>C.esc(s),f=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>');
// у завданнях виклики на зразок pay(50, 30) показуємо як код
const fc=s=>s.includes('`')?f(s):esc(s).replace(/[a-zA-Z_$][\w$]*\([^()]*\)/g,'<code>$&</code>');
const END={lap:'Крок зроблено',read:'Прочитав',kata:'Задачу зроблено',bot:'Рівень пройдено'};
const ic=(d,x='')=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" ${x}/></svg>`,PLAY=ic('M8 5l11 7-11 7z','fill="currentColor"');
const spk=(t,g)=>`<button class="spk" data-s="say" data-t="${esc(t)}" data-l="${g}" aria-label="Послухати: ${esc(t)}">${PLAY}</button>`;
function say(t,g){const s=window.speechSynthesis;if(!s)return C.toast('На цьому пристрої немає озвучення');s.cancel();const u=new SpeechSynthesisUtterance(t.replace(/\(.*?\)/g,'').trim());u.lang=g;u.rate=.85;
 const v=s.getVoices().filter(x=>x.lang.replace('_','-').toLowerCase()===g.toLowerCase());const b=v.find(x=>x.default)||v[0];if(b)u.voice=b;s.speak(u)}
const head=(t,n)=>`<div class="lh"><button class="bk" data-s="back">${ic('M15 5l-7 7 7 7')}Назад</button><span class="mut">${t}</span></div>${n!=null?`<div class="bar"><i style="width:${n}%"></i></div>`:''}`;
/* ---- урок ---- */
const put=()=>{clearTimeout(tm);tm=0;if(!dirty||!l||l.vt)return;dirty=0;C.save('notes',l.id,{...st,d:TODAY()})},touch=now=>{dirty=1;clearTimeout(tm);tm=setTimeout(put,now?0:600)};
const SQK=['SELECT ','FROM ','WHERE ','ORDER BY ','JOIN ','ON ','GROUP BY ','COUNT(*)','AND '];
const KEYS={sql:['*',',','=','<','>',"'",'(',')','.','%',';'],html:['<','>','/','=','"','{','}',':',';','.','#','-','⇥'],js:['(',')','{','}','=','>','"','`','$','[',']',';','.',',','+','-','*','/','<','!','&','|','?',':','⇥']};
// готові команди для робота: з’являються, коли рівень їх пояснив
const CMD=[[1,'forward()','forward();\n'],[2,'left()','left();\n'],[2,'right()','right();\n'],[3,'pick()','pick();\n'],[4,'for','for (let i = 0; i < 4; i++) {\n  \n}\n'],[6,'wall()','wall()'],[6,'while','while (!wall()) {\n  \n}\n'],[7,'if','if (box()) '],[7,'box()','box()'],[8,'goal()','goal()'],[8,'function','function name() {\n  \n}\n']];
const ANS='autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"';
// третє поле це звук: його видно на кнопці, а натиснеш, і почуєш слово
const list=(w,g)=>`<ul class="wl">${w.map(([a,b,z])=>`<li>${z?`<button class="spk snd" data-s="say" data-t="${esc(a)}" data-l="${g}" aria-label="Послухати: ${esc(a)}">${esc(z)}</button>`:spk(a,g)}<b lang="${g}">${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul>`;
/* ---- урок по кроках: пояснення, приклад і одразу вправа саме до нього ---- */
const par=a=>{let o='',u=[];const end=()=>{if(u.length)o+=`<ul class="pts">${u.map(s=>`<li>${f(s)}</li>`).join('')}</ul>`;u=[]};for(const s of a||[])if(s.startsWith('- '))u.push(s.slice(2));else{end();o+=`<p>${f(s)}</p>`}end();return o};
const part=(s,i)=>`<div class="stp"><h2><span class="sn" aria-hidden="true">${i+1}</span><span>${f(s.h)}</span></h2>${par(s.p)}${s.c?`<pre><code>${esc(s.c)}</code></pre>`:''}${s.v?`<div class="pvw"><p class="mut sm">Так це показує браузер:</p><iframe class="pv" data-v="${i}" sandbox="allow-scripts" title="Приклад у браузері"></iframe></div>`:''}${s.w?list(s.w,s.g||'en-US'):''}${s.b?`<div class="sbd">${s.b.map(([z,w])=>`<button data-s="say" data-t="${esc(w)}" data-l="${s.g||'en-US'}" aria-label="Послухати: ${esc(w)}"><b>${esc(z)}</b><small lang="en">${esc(w)}</small></button>`).join('')}</div>`:''}${s.n?`<p class="note">${f(s.n)}</p>`:''}${s.x.map(j=>l.x?.[j]?ex(l.x[j],j):'').join('')}</div>`;
const rest=()=>(l.x||[]).map((_,i)=>i).filter(i=>!l.s.some(s=>s.x.includes(i)));
function ex(x,i){const ok=st.ok?.[i],n=l.x.length>1?`Вправа ${i+1} з ${l.x.length}`:'';
 let h=`<div class="ex ${ok?'ok':''}" data-i="${i}"><p class="xn">${ok?ic('M5 13l5 5L19 7'):''}<span>${n||(ok?'Розв’язано':'')}</span></p>${x.from&&LS.by[x.from]?`<p class="mut sm">${esc(LS.by[x.from].t)}</p>`:''}<p>${fc(x.d)}</p>${x.say?`<button class="soft lsn" data-s="say" data-t="${esc(x.say)}" data-l="${x.g||'en-US'}">${PLAY}Послухати</button>`:''}`;
 if(x.k==='type')h+=`<form><input class="ans" aria-label="Відповідь" ${ANS} ${x.en?'lang="en"':''} value="${ok?esc(st.a?.[i]||''):''}"><button class="soft">Перевірити</button></form><div class="res" role="status"></div>`;
 else if(x.k==='pick')h+=`<div class="ops">${x.o.map((o,j)=>`<button data-s="pick" data-j="${j}" class="${ok&&j===x.a?'y':''}">${f(o)}</button>`).join('')}</div><div class="res" role="status"></div>`;
 else{const code=st.code?.[i]??x.s??'',fr=x.k==='html'||x.html,bot=x.k==='bot';
  h+=`${bot?`${x.maps.length>1?`<div class="opt" role="group" aria-label="Карта">${x.maps.map((_,j)=>`<button data-s="map" data-j="${j}" aria-pressed="${!j}">Карта ${j+1}</button>`).join('')}</div>`:''}<div class="bd0">${Bot.board(x.maps[0])}</div>`:''}${x.k==='sql'?tabs(x,l.id==='sql-01'&&!i):''}${x.html?`<p class="mut sm">Сторінка вже готова, твій код її оживляє:</p><pre><code>${esc(x.html.replace(/<style>.*?<\/style>\n?/s,''))}</code></pre>`:''}
  <div class="ide"><div class="keys" role="group" aria-label="Символи">${bot?CMD.filter(c=>c[0]<=(l.tr==='bot'?l.i:99)).map(c=>`<button class="cmd" data-s="key" data-k="${esc(c[2])}">${c[1]}</button>`).join(''):x.k==='sql'?SQK.map(k=>`<button class="cmd" data-s="key" data-k="${k}">${k.trim()}</button>`).join(''):''}${KEYS[bot?'js':x.k].map(k=>`<button data-s="key" data-k="${esc(k)}" aria-label="${k==='⇥'?'Відступ':esc(k)}">${esc(k)}</button>`).join('')}</div>
  <textarea class="code" aria-label="Код" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" rows="6">${esc(code)}</textarea></div>
  <div class="row"><button class="btn" data-s="run">${bot?'Запустити':'Перевірити'}</button><button class="soft" data-s="reset">Скинути</button></div><div class="res" role="status"></div>
  ${fr?`<p class="mut sm">Так це показує браузер:</p><iframe class="pv" sandbox="allow-scripts allow-forms" title="Як це показує браузер"></iframe>`:''}`}
 return h+'</div>'}
// таблиці бази: що в них лежить, видно одразу
const grid=(c,r,n=99)=>`<div class="tw"><table class="tb"><tbody><tr>${c.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>${r.slice(0,n).map(q=>`<tr>${q.map(v=>v==null?'<td class="mut">NULL</td>':`<td>${esc(typeof v==='number'?Math.round(v*1e4)/1e4:v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const tabs=(x,o)=>{const D=Sql.tables(x.db);return`<details class="qa" ${o?'open':''}><summary>Таблиці: ${Object.keys(D).join(', ')}</summary>${Object.entries(D).map(([t,q])=>`<p style="margin-top:12px"><b>${t}</b></p>${grid(q.c,q.r)}`).join('')}</details>`};
function finv(){const n=l.x.length,k=l.x.filter((_,i)=>st.ok?.[i]).length,nx=C.next();
 if(st.end)return`<div class="note"><h3>${st.end.good?'Залік складено':'Поки не складено'}: ${st.end.r} з ${st.end.n}</h3><p>${st.end.good?'Те, що вийшло не одразу, ще прийде в роботу над помилками.':'Треба вісім із десяти. Слабкі вправи вже чекають у роботі над помилками, потім спробуй ще раз.'}</p></div><button class="soft wide" data-s="back">Назад</button>`;
 if(l.vt==='exam')return`<p class="mut">Розв’язано ${k} з ${n}.</p><button class="${k===n?'btn':'soft'} wide" data-s="exend">Завершити залік</button>`;
 return k<n?`<p class="mut">Лишилось ${n-k}.</p>`:`<div class="note"><h3>Помилки закрито</h3><p>Що вийшло одразу, повернеться за кілька днів, щоб не забулось.</p></div>${nx?`<div class="note nx"><p class="mut sm">Далі</p><h3>${esc(nx.t)}</h3><p class="mut">${esc(nx.s)}</p><button class="btn" data-s="go" data-h="${nx.h}">Відкрити</button></div>`:''}<button class="soft wide" data-s="back">До списку</button>`}
const FB=['','Легко','Нормально','Важко'];
function fin(){if(l.vt)return finv();const d=L.passed(C.S).get(l.id),miss=(l.x||[]).map((_,i)=>st.ok?.[i]?0:i+1).filter(Boolean),nx=C.next(l.id);
 if(d)return`<div class="note"><h3>Зроблено${d===TODAY()?'':' '+L.nice(d)}</h3>${LS.cards(l).length&&d===TODAY()?`<p>Завтра програма спитає тебе про це картками.</p>`:''}</div><div class="blk"><p>Як тобі цей урок?</p><div class="opt" role="group" aria-label="Як тобі цей урок">${[1,2,3].map(n=>`<button data-s="fb" data-j="${n}" aria-pressed="${st.fb===n}">${FB[n]}</button>`).join('')}</div>${st.fb===3&&Store.cloud?`<button class="lnk" data-s="easier">Скласти такий самий, але простіший</button>`:''}</div>
  ${nx?`<div class="note nx"><p class="mut sm">Далі</p><h3>${esc(nx.t)}</h3><p class="mut">${esc(nx.s)}</p><button class="btn" data-s="go" data-h="${nx.h}">Відкрити</button></div>`:d===TODAY()?`<p class="mut">На сьогодні з телефона це все.</p>`:''}
  <div class="row"><button class="soft" data-s="back">До списку</button><button class="soft" data-s="undo">Повернути в чергу</button></div>`;
 return`<div class="res" id="fr" role="status"></div><button class="btn wide" data-s="done" ${miss.length?`data-m="${miss.join(', ')}"`:''}>${END[l.tr]||'Урок зроблено'}</button>`}
function lesson(id,v){l=v||LS.by[id];kind='les';cur=-1;tries={};dirty=0;if(!l){location.replace('#today');return}
 st=v?{}:structuredClone(C.S.notes[id]||{});const X=l.x||[],lap=l.tr==='lap';$('les').dataset.tr=l.tr;
 $('les').innerHTML=`${head(C.num(l))}
 ${l.pic?`<figure class="fig">${Art.svg(l.pic)}</figure>`:''}<h1 class="lt" id="lt" tabindex="-1">${f(l.t)}</h1>${l.w?`<p class="why">${f(l.w)}</p>`:''}${l.tr==='lap'&&L.fsOn(C.S,TODAY())?'<p class="note">Спершу домашка з курсу. Лишився час: роби цей крок.</p>':''}
 ${typeof Hw!=='undefined'&&!l.vt?Hw.why(l.id):''}${l.s?l.s.map(part).join(''):''}
 ${l.words?`<div class="blk"><div class="top" style="align-items:center"><h2>10 слів</h2><button class="lnk" data-s="hide">Сховати переклад</button></div>${list(l.words,'en-US')}<p class="mut sm">Натисни ▶ і повтори вголос тричі. Потім сховай переклад і згадуй: торкнись рядка, щоб перевірити. Не чути? Вимкни беззвучний режим.</p></div>`:''}
 ${lap?`<div class="hab"><ul class="ls">${l.p.map((s,i)=>`<li><button class="t two" data-s="chk" data-j="${i}" aria-pressed="${!!st.chk?.[i]}"><span class="ck" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 13l5 5L19 7"/></svg></span><span>${f(s)}</span></button></li>`).join('')}</ul></div>`:l.p?.length&&!l.s?`<div class="blk">${l.words?'<h2>Правило</h2>':''}${l.p.length>1?`<ul class="pts">${l.p.map(s=>`<li>${f(s)}</li>`).join('')}</ul>`:`<p>${f(l.p[0])}</p>`}</div>`:''}
 ${l.tx?`<div class="rdg">${l.tx.map(s=>s.startsWith('## ')?`<h2>${f(s.slice(3))}</h2>`:s.startsWith('```')?`<pre><code>${esc(s.slice(3))}</code></pre>`:`<p>${f(s)}</p>`).join('')}</div>`:''}${l.c?`<pre><code>${esc(l.c)}</code></pre>`:''}
 ${l.act?`<div class="note"><h3>Спробуй</h3><p>${f(l.act)}</p></div>`:''}
 ${l.lab?`<div class="blk"><h2>Дослід: ${esc(Labs.L[l.lab].t.toLowerCase())}</h2><div class="lab" id="lab"></div></div>`:''}
 ${l.fin?`<div class="note"><b>Готово, коли:</b> ${f(l.fin)}</div>`:''}
 ${l.cm?`<div class="blk"><p class="mut sm">Коміт наприкінці:</p><div class="cm"><code>git commit -m "${esc(l.cm)}"</code><button class="lnk" data-s="copy" data-t="git commit -m &quot;${esc(l.cm)}&quot;">Копіювати</button></div></div>`:''}
 ${l.s?rest().length?`<div class="blk"><h2>Перевір себе</h2>${rest().map(i=>ex(X[i],i)).join('')}</div>`:'':X.length?`<div class="blk"><h2>${l.words?'Напиши сам':l.tr==='bot'?'Керуй':X.length>1?'Вправи':'Вправа'}</h2>${X.map(ex).join('')}</div>`:''}
 ${l.pl?`<div class="blk"><h2>Польською на роботі</h2>${list(l.pl,'pl-PL')}</div>`:''}
 ${l.hm?`<div class="note"><h3>Удома, за ноутбуком</h3><p>${f(l.hm)}</p></div>`:''}
 ${l.q?.length?`<div class="blk"><h2>${l.s?'Згадай без підказки':'Перевір себе'}</h2><p class="mut sm">Спершу скажи відповідь, потім відкрий.</p>${l.q.map(([a,b])=>`<details class="qa"><summary>${f(a)}</summary><p>${f(b)}</p></details>`).join('')}</div>`:''}
 ${l.vt==='fix'?'<button class="lnk" data-s="ask">Не виходить? Поклич ментора</button>':''}${l.words||l.vt?'':`${/^(read|lap)$/.test(l.tr)&&!l.tx?'':`<button class="lnk" data-s="ask">${l.tx?'Є запитання? Поклич ментора':'Не виходить? Поклич ментора'}</button>`}<label class="nt">${l.n?f(l.n):lap?'Що було найважче? Одне речення.':'Поясни своїми словами, ніби другові. 1–2 речення.'}<textarea id="nt" rows="3" placeholder="Можна з помилками, головне сам">${esc(st.t||'')}</textarea></label>`}
 ${l.u||l.u2||l.te?`<div class="blk"><h2>${l.words?'Послухай':l.tr==='robo'?'Посилання':'Хочеш глибше'}</h2>${l.te?`<button class="lk" data-s="go" data-h="t/${l.te}"><span>У довіднику: ${esc(Tech.E[l.te].t)}</span>${ic('M9 5l7 7-7 7')}</button>`:''}${[l.u,l.u2].filter(Boolean).map(u=>`<a class="lk" href="${esc(u[1])}" target="_blank" rel="noopener">${esc(u[0])}${ic('M7 17L17 7M9 7h8v8')}</a>`).join('')}</div>`:''}
 ${X.length&&!l.vt?`<p class="mut sm">Вправи перевірено ${L.nice(l.ck||LS.CK)}: розв’язок проходить, заготовка ні.${l.ai===2?' Текст склав Claude без пошуку джерел: сумніваєшся, перепитай.':''}</p>`:''}${l.src?.length?`<details class="qa"><summary>Звірено з джерелами: ${l.src.length}</summary>${l.src.filter(u=>/^https:\/\//.test(u[1])).map(u=>`<a class="lk" href="${esc(u[1])}" target="_blank" rel="noopener"><span>${esc(u[0])}</span>${ic('M7 17L17 7M9 7h8v8')}</a>`).join('')}</details>`:''}
 <div class="blk" id="fin">${fin()}</div>${l.tr==='my'?'<button class="wide" data-s="delmy" style="color:var(--hot);font-weight:600;min-height:48px">Видалити цей урок</button>':''}`;
 if(l.lab)stop=Labs.mount(l.lab,$('lab'));document.querySelectorAll('#les .code').forEach(grow);
 document.querySelectorAll('#les .pv[data-v]').forEach(e=>{const s=l.s[e.dataset.v];R.check({k:'html',t:[]},s.v===1?s.c:s.v,e,1)});
 document.querySelectorAll('#les .ex').forEach(b=>{const x=l.x[b.dataset.i];if(b.querySelector('.pv'))R.check(x,b.querySelector('.code').value,b.querySelector('.pv'),1)})}
const grow=t=>{t.style.height='auto';t.style.height=Math.min(520,t.scrollHeight+4)+'px'};
// вставка через команду редактора: так працює «скасувати» на телефоні
// Safari на свою ж вставку знову кидає beforeinput: поки вставляємо самі, обробник нижче мовчить, інакше } викликала б себе без кінця
let own=0;const ins=(t,s)=>{own++;try{t.focus({preventScroll:true});if(!document.execCommand('insertText',false,s)){t.setRangeText(s,t.selectionStart,t.selectionEnd,'end');t.dispatchEvent(new Event('input',{bubbles:true}))}}finally{own--}};
const key=(t,k)=>{if(k==='}')return shut(t);const p=t.selectionStart;ins(t,k==='⇥'?'  ':k);const i=k.indexOf('\n  \n');if(i>0){const q=p+i+3;t.setSelectionRange(q,q)}};
// дужка, що закриває, сама стає під свій рядок
const shut=t=>{const p=t.selectionStart,a=t.value.slice(0,p);if(p===t.selectionEnd&&/^ {2,}$/.test(a.slice(a.lastIndexOf('\n')+1)))t.setSelectionRange(p-2,p);ins(t,'}')};
const won=(b,i,v)=>{const nw=!st.ok?.[i];(st.ok??={})[i]=true;if(l.vt&&nw)Grow.won(l,i,!tries[i]);if(v!=null)(st.a??={})[i]=v;touch(1);b.classList.add('ok');const n=b.querySelector('.xn');if(!n.querySelector('svg'))n.insertAdjacentHTML('afterbegin',ic('M5 13l5 5L19 7'));if(l.x.length<2)n.querySelector('span').textContent='Розв’язано';$('fin').innerHTML=fin()};
// помилка рахується, поки вправу ще не розв’язано: такі вправи повернуться
const slip=i=>{tries[i]=(tries[i]||0)+1;if(!l.vt&&!st.ok?.[i]){(st.er??={})[i]=(st.er[i]||0)+1;touch(1)}};
const lost=(b,i)=>{slip(i);return tries[i]>1&&l.vt!=='exam'?`<button class="lnk" data-s="sol">${l.x[i].k==='type'?'Показати відповідь':'Показати розв’язок'}</button>`:''};
// підказка до англійського речення: скільки слів від початку вже правильні
function near(x,v){const a=R.eng(v).split(' ').filter(Boolean);let n=0;for(const t of x.a.flatMap(R.vr)){const b=R.eng(t).split(' ');let i=0;while(i<a.length&&a[i]===b[i])i++;n=Math.max(n,i)}return n?`Початок правильний: ${n} ${L.pl(n,'слово','слова','слів')}. Далі ще подумай.`:'Поки ні. Глянь на правило й слова вище.'}
function answer(form){const b=form.closest('.ex'),i=+b.dataset.i,x=l.x[i],v=form.querySelector('input').value.trim(),r=b.querySelector('.res');if(!v)return;
 if(R.typed(x,v)){r.innerHTML=`<p class="y">Правильно${x.k==='type'&&!x.en&&R.plain(x.s).toLowerCase()!==R.plain(v).toLowerCase()?': '+f(x.s):''}</p>`;form.querySelector('input').blur();won(b,i,v)}
 else r.innerHTML=`<p class="n">${x.en?near(x,v):'Поки ні. Відповідь є в поясненні вище.'}</p>${lost(b,i)}`}
async function run(b){const i=+b.dataset.i,x=l.x[i],r=b.querySelector('.res'),t=b.querySelector('.code'),bt=b.querySelector('[data-s=run]');bt.disabled=true;r.innerHTML='<p class="mut">Перевіряю…</p>';
 const my=l;if(x.k==='bot')return drive(b,i,x,t.value,r,bt);if(x.k==='sql')return query(b,i,x,t.value,r,bt);const o=await R.check(x,t.value,b.querySelector('.pv'));if(my!==l||!b.isConnected)return;bt.disabled=false;
 const e=o.error,all=!e&&o.res.length===x.t.length&&o.res.every(q=>q.ok),em=q=>`${R.ERR[q.n]||'Щось пішло не так.'} <span class="raw">${esc(q.n)}: ${esc(q.m)}</span>`,first=o.res.find(q=>q.e);
 r.innerHTML=(e?`<p class="n">${/^(Час вийшов|Сторінка)/.test(e.n)?`${esc(e.n)}. ${esc(e.m)}`:e.m==='Вічний цикл'?'Вічний цикл: умова ніколи не стає хибною.':em(e)}</p>`:`<ul class="ts">${x.t.map((q,j)=>`<li class="${o.res[j]?.ok?'y':'n'}">${ic(o.res[j]?.ok?'M5 13l5 5L19 7':'M7 7l10 10M17 7L7 17')}<span>${fc(q[0])}</span></li>`).join('')}</ul>${first&&!all?`<p class="n">${em(first.e)}</p>`:''}`)
  +(o.logs?.length?`<p class="mut sm">Консоль:</p><pre><code>${esc(o.logs.join('\n'))}</code></pre>`:'')+(all?'<p class="y">Усе працює. Молодець!</p>':lost(b,i));
 if(all)won(b,i)}
// SQL: показуємо таблицю, яку повернув запит, навіть коли вона не та
function query(b,i,x,code,r,bt){const o=Sql.check(x,code);bt.disabled=false;r.innerHTML=o.err?`<p class="n">${esc(o.err)}</p>${lost(b,i)}`:`${o.n!=null?`<p class="mut sm">Змінено рядків: ${o.n}. Таблиця тепер:</p>`:''}${grid(o.c,o.r,12)}${o.r.length?'':'<p class="mut">Порожньо: жоден рядок не підійшов.</p>'}${o.ok?'<p class="y">Саме те, що треба!</p>':`<p class="n">${esc(o.m)}</p>${lost(b,i)}`}`;if(o.ok)won(b,i)}
// робот: спершу показуємо, як він їде, потім кажемо, що вийшло
async function drive(b,i,x,code,r,bt){const my=l,o=await Bot.check(x,code);if(my!==l||!b.isConnected)return;let m=o.runs.findIndex(q=>!q.ok);if(m<0)m=+(b.querySelector('[data-s=map][aria-pressed=true]')?.dataset.j||0);b.querySelectorAll('[data-s=map]').forEach(q=>q.setAttribute('aria-pressed',+q.dataset.j===m));const q=o.runs[m];r.innerHTML='<p class="mut">Їде…</p>';b.querySelector('.bd0').scrollIntoView({block:'center',behavior:'smooth'});halt?.();
 halt=Bot.play(b.querySelector('.bd0'),x.maps[m],q,()=>{if(my!==l||!b.isConnected)return;bt.disabled=false;const e=q.err;r.innerHTML=`<ul class="ts">${o.t.map(([n,k])=>`<li class="${k?'y':'n'}">${ic(k?'M5 13l5 5L19 7':'M7 7l10 10M17 7L7 17')}<span>${esc(n)}</span></li>`).join('')}</ul>${e?`<p class="n">${/^(Error|RangeError|Час)/.test(e.n)?esc(e.m):`${R.ERR[e.n]||'Щось пішло не так.'} <span class="raw">${esc(e.n)}: ${esc(e.m)}</span>`}</p>`:!q.ok?`<p class="n">${q.left?`Лишилось коробок: ${q.left}.`:'Робот не на зарядці.'}</p>`:''}${q.logs.length?`<pre><code>${esc(q.logs.join('\n'))}</code></pre>`:''}${o.ok?'<p class="y">Рівень пройдено!</p>':lost(b,i)}`;if(o.ok)won(b,i)})}
// що зараз перед очима: ментор бере звідси вправу, відповідь і результат перевірки
let cur=-1;
function ctx(){if(kind!=='les'||!l)return null;let i=l.x?.[cur]?cur:(l.x||[]).findIndex((_,j)=>!st.ok?.[j]);const x=l.x?.[i],b=$('les').querySelector(`.ex[data-i="${i}"]`),p=b?.querySelector('.ops .y,.ops .n'),v=b?.querySelector('.code,.ans')?.value??p?.textContent??'';return{l,i,x,own:!!l.x?.[cur],v:x?.s!=null&&x.k!=='type'&&v.trim()===x.s.trim()?'':v.trim(),r:b?.querySelector('.res')?.innerText.trim()||''}}
function sol(b){const i=+b.dataset.i,x=l.x[i];b.querySelector('.res').innerHTML=x.k==='type'?`<p>Правильно: <code>${esc(x.s)}</code></p><p class="mut sm">Тепер напиши це сам.</p>`:`<p><b>Один із розв’язків</b></p><pre><code>${esc(x.r.replace(/data:image[^"]+/g,'…'))}</code></pre><p class="mut sm">Знайди, чим він відрізняється від твого. Потім напиши сам, не підглядаючи.</p>`}
/* ---- картки ---- */
let q=[],tot=0,seen=0,cd=null,open=0;
function cards(){kind='cards';l=null;q=L.due(C.S,TODAY()).slice(0,L.LIM);tot=q.length;seen=0;next()}
function next(){cd=q[0]||null;open=0;if(!cd)return doneCards();draw()}
function draw(){const rev=cd.lang&&cd.b%2===1,front=rev?cd.a:cd.f,TR=LS.TR[cd.tr];
 $('les').innerHTML=`${head(`${Math.min(tot,seen+1)} з ${tot}`,seen/tot*100)}<div class="cd"><p class="mut sm">${cd.lang==='pl-PL'?'Польська':TR?.n||(cd.tr==='t'?'Довідник: згадай назву':'Моя картка')}${cd.lang?(rev?': згадай переклад і скажи вголос':': що це означає?'):''}</p><p class="cf" id="lt" tabindex="-1">${f(front)}</p>${cd.lang&&(!rev||open)?spk(cd.f,cd.lang):''}${open?`<p class="ca">${f(rev?cd.f:cd.a)}</p>`:''}</div>
 <div class="cbt">${open?`<button class="soft" data-s="g0">Не знав</button><button class="btn" data-s="g1">Знав</button><button class="soft" data-s="g2">Легко</button>`:`<button class="btn wide" data-s="flip">Показати відповідь</button>`}</div>`}
function mark(g){const c=cd,again=c.again;q.shift();
 // друга спроба за сеанс не рахується: картка й так прийде завтра
 if(!again){const n=L.grade({b:c.b,l:c.l,n:c.n},g,TODAY());seen++;if(!q.length||q.every(x=>x.again))C.save('days',TODAY(),L.cardsDone(C.S,TODAY()));C.save('cards',c.id,n)}
 if(!g)q.splice(Math.min(q.length,6),0,{...c,b:0,again:1});next()}
function doneCards(){const left=L.due(C.S,TODAY()).length,nx=C.next();$('les').innerHTML=`${head('Картки',100)}<div class="blk"><h1 class="lt" id="lt" tabindex="-1">${tot?'Картки пройдено':'Карток на сьогодні немає'}</h1><p>${left?`Ще чекають ${left}. Можна зараз, можна завтра.`:tot?'Чого не знав, програма спитає завтра. Що знав, з’явиться пізніше.':'Вони з’являться завтра після першого закритого уроку.'}</p></div>
 ${left?'<button class="btn wide" data-s="more">Ще картки</button>':''}${nx?`<div class="note nx"><p class="mut sm">Далі</p><h3>${esc(nx.t)}</h3><p class="mut">${esc(nx.s)}</p><button class="btn" data-s="go" data-h="${nx.h}">Відкрити</button></div>`:''}<button class="soft wide" data-s="back">До списку</button>`}
/* ---- звіт ---- */
function report(){kind='report';l=null;$('les').innerHTML=`${head('Звіт тижня')}<h1 class="lt" id="lt" tabindex="-1">Звіт для Claude</h1><p>Скопіюй і встав у чат. Claude перевірить твої пояснення, знайде слабкі місця й підкаже, що змінити в плані.</p><button class="btn wide" data-s="rep">Скопіювати звіт</button><pre class="rp"><code id="rt">${esc('Перевір мій тиждень: де я помиляюсь у поясненнях, що повторити і чи треба міняти план.\n\n'+L.report(C.S,TODAY()))}</code></pre>`}
/* ---- події ---- */
const ACT={back(){C.back()},say(b){say(b.dataset.t,b.dataset.l)},hide(b){const w=$('les').querySelector('.wl'),h=w.classList.toggle('hid');w.querySelectorAll('.see').forEach(x=>x.classList.remove('see'));b.textContent=h?'Показати переклад':'Сховати переклад'},
 pick(b){const x=b.closest('.ex'),i=+x.dataset.i,j=+b.dataset.j,ok=j===l.x[i].a;x.querySelectorAll('.ops button').forEach(o=>o.classList.remove('n'));b.classList.add(ok?'y':'n');x.querySelector('.res').innerHTML=`<p class="${ok?'y':'n'}">${ok?'Правильно':l.vt==='exam'?'Ні. Спробуй ще, але в залік ця вже не йде.':'Ні. Перечитай пояснення й вибери ще раз.'}</p>`;ok?won(x,i):slip(i)},
 key(b){key(b.closest('.ide').querySelector('textarea'),b.dataset.k)},ask(){Mentor.open()},delmy(){const id=l.id,x=C.S.mine[id];C.save('mine',id,{...x,del:true});C.mine();C.toast('Урок видалено',()=>{C.save('mine',id,x);C.mine()});C.back()},
 map(b){const x=b.closest('.ex');halt?.();x.querySelectorAll('[data-s=map]').forEach(q=>q.setAttribute('aria-pressed',q===b));x.querySelector('.bd0').innerHTML=Bot.board(l.x[x.dataset.i].maps[b.dataset.j])},run(b){run(b.closest('.ex'))},sol(b){sol(b.closest('.ex'))},
 reset(b){const x=b.closest('.ex'),i=+x.dataset.i,t=x.querySelector('.code'),old=t.value;const set=v=>{t.value=v;(st.code??={})[i]=v;touch();grow(t);x.querySelector('.res').innerHTML='';peek(x)};set(l.x[i].s);C.toast('Код повернуто на початок',()=>set(old))},
 chk(b){const j=b.dataset.j,on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);(st.chk??={})[j]=on;touch(1)},
 copy(b){C.copy(b.dataset.t,'Скопійовано')},rep(){C.copy($('rt').textContent,'Звіт скопійовано. Встав його в чат.');const d=TODAY(),t=L.plan(C.S,d).list.find(t=>t.type==='report');if(t&&L.copy(C.S,d).done[t.id]==null)C.save('days',d,L.tick(C.S,d,t.id))},
 done(b){if(b.dataset.m&&!b.dataset.y){b.dataset.y=1;$('fr').innerHTML=`<p class="n">Не розв’язано: ${b.dataset.m}. Краще повернись до них, це і є навчання.</p>`;b.textContent='Закрити без них';b.classList.replace('btn','soft');return}
  put();const d=C.day();C.save('days',d,L.finish(C.S,d,l.id));$('fin').innerHTML=fin();$('fin').scrollIntoView({block:'center'})},
 undo(){const n=L.unfinish(C.S,l.id);if(n)C.save('days',n.date,n);$('fin').innerHTML=fin()},fb(b){st.fb=+b.dataset.j;touch(1);$('fin').innerHTML=fin();if(st.fb===3)C.toast('Запам’ятав: до цієї теми ще повернемось')},easier(){C.out('make/'+encodeURIComponent((l.t+', простіше').replace(/\//g,' ')))},exend(b){const k=l.x.filter((_,i)=>st.ok?.[i]).length;if(k<l.x.length&&!b.dataset.y){b.dataset.y=1;b.textContent=`Завершити, хоч лишилось ${l.x.length-k}`;return}st.end=Grow.grade(l,st.ok||{},tries);$('fin').innerHTML=fin();$('fin').scrollIntoView({block:'center'})},
 go(b){const h=b.dataset.h;h.startsWith('t/')?C.out(h):location.replace('#'+h)},
 flip(){open=1;draw();if(!matchMedia('(pointer:coarse)').matches)$('les').querySelector('[data-s=g1]').focus()},g0(){mark(0)},g1(){mark(1)},g2(){mark(2)},more(){cards()}};
const peek=b=>{const x=l.x[b.dataset.i],p=b.querySelector('.pv');if(p&&x.k==='html')R.check(x,b.querySelector('.code').value,p,1)};let pt=0;
function init(c){C=c;const E=$('les');
 E.addEventListener('pointerdown',e=>{if(e.target.closest('[data-s=key]'))e.preventDefault()});   // клавіатура телефона не ховається
 E.addEventListener('click',e=>{if(!kind)return;const o=e.target.closest('.ex');if(o)cur=+o.dataset.i;const b=e.target.closest('[data-s]');if(b){if(!b.disabled)ACT[b.dataset.s](b);return}const w=e.target.closest('.wl.hid li');if(w)w.classList.toggle('see')});
 E.addEventListener('submit',e=>{if(!kind)return;e.preventDefault();cur=+e.target.closest('.ex').dataset.i;answer(e.target)});
 E.addEventListener('beforeinput',e=>{const t=e.target,s=e.data;if(own||!s||!/^insert(Text|ReplacementText)$/.test(e.inputType)||!t.matches('.code,.ans'))return;if(s==='}'&&t.matches('.code')){e.preventDefault();return shut(t)}if(!/[“”„«»‘’—]/.test(s))return;if(s.length>2)return;e.preventDefault();ins(t,s.replace(/[“”„«»]/g,'"').replace(/[‘’]/g,"'").replace(/—/g,'--'))});
 E.addEventListener('keydown',e=>{const t=e.target;if(e.key!=='Enter'||e.isComposing||!t.matches('.code'))return;const a=t.value.slice(0,t.selectionStart),p=a.slice(a.lastIndexOf('\n')+1).match(/^ */)[0],x=/[{([]\s*$/.test(a)?'  ':'';if(!p&&!x)return;e.preventDefault();ins(t,'\n'+p+x)});
 E.addEventListener('input',e=>{if(!kind||!l)return;const t=e.target;if(t.id==='nt'){st.t=t.value;touch();return}if(!t.matches('.code'))return;const b=t.closest('.ex');(st.code??={})[b.dataset.i]=t.value;touch();grow(t);clearTimeout(pt);pt=setTimeout(()=>{if(b.isConnected)peek(b)},700)});
 addEventListener('pagehide',put);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')put()})}
const quit=()=>{put();stop?.();halt?.();stop=halt=null;window.speechSynthesis?.cancel()};
function show(k,id){quit();$('les').hidden=false;if(k==='fix'||k==='exam'){const v=Grow[k](id);if(!v){$('les').innerHTML='';kind='';return location.replace(k==='exam'?'#m/'+id:'#today')}lesson(v.id,v)}else if(k==='les')lesson(id);else if(k==='cards')cards();else report();$('lt')?.focus({preventScroll:true})}
function close(){quit();clearTimeout(pt);l=null;kind='';$('les').hidden=true;$('les').innerHTML=''}
return{init,show,close,put,say,grow,key,ctx}})();
