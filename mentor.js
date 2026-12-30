// Ментор: кнопка збоку. Збирає урок, вправу й відповідь у запит і відкриває Claude. Ключів тут немає й бути не може: файл бачать усі.
const Mentor=(()=>{
const $=i=>document.getElementById(i),MAX=7000;let C,on='';
const RULE='Будь моїм ментором. Веди українською, простими словами, по одному маленькому кроку. Після кожного кроку став одне запитання й чекай моєї відповіді. Готовий розв’язок не давай: краще підказка. Якщо я помилився, покажи, де саме, і дай спробувати ще раз. Я початківець і пишу з телефона.';
const cut=(s,n)=>s.length>n?s.slice(0,n)+'\n…':s;
const les=c=>c.l.vt==='exam'?`Я складаю ${c.l.t}. Це залік: підказок і відповідей не давай, лише підбадьор.`:`Мій урок: «${c.l.t}» (${C.num(c.l)}).`;
const theory=l=>[l.tx?`Текст розділу:\n${l.tx.map(s=>s.replace(/^(## |```)/,'')).join('\n')}\nСпробуй: ${l.act}`:'',l.p?.length?'У поясненні було:\n'+l.p.map(s=>'- '+s).join('\n'):'',l.words?'Слова: '+l.words.map(w=>w[0]).join(', '):'',l.c?'Приклад:\n'+l.c:''].filter(Boolean).join('\n');
const task=c=>!c.x?'':`Вправа ${c.i+1}: ${c.x.d}${c.x.k==='sql'?`\nТаблиці: ${Object.entries(Sql.tables(c.x.db)).map(([t,q])=>`${t}(${q.c.join(', ')})`).join('; ')}`:''}${c.x.o?'\nВаріанти: '+c.x.o.join(' / '):''}${c.x.html?'\nГотова сторінка:\n'+cut(c.x.html,500):''}${c.x.maps?'\nКарта: '+c.x.maps.map(m=>m.join(' / ')).join(' ; ')+'. Команди: forward, left, right, pick, wall, box, goal.':''}`;
const work=c=>!c.x?'':(c.v?`Я написав:\n${cut(c.v,1200)}`:'Я ще нічого не написав.')+(c.r?`\nПрограма каже: ${cut(c.r,400)}`:'');
// що можна попросити: [назва, пояснення, прохання, чи треба вправа]
function menu(){const c=Study.ctx(),w=!c&&Hw.ctx();
 // домашка: підказуємо й перевіряємо, але робить її він сам
 if(w)return{h:'Домашка: '+w.t,q:Hw.plain(w),th:'',it:[['З чого почати','Поясню завдання простими словами','Поясни мені це завдання простими словами і спитай, що я вже вмію. Тоді підкажи перший маленький крок. Готового розв’язку не давай.'],['Я застряг','Одна підказка до наступного кроку','Я застряг на наступному незробленому кроці. Спитай, що саме не виходить, і дай одну підказку.'],['Перевір перед здачею','Чек-лист, по одному пункту','Пройди зі мною чек-лист по одному пункту: питай, як саме я це перевірив. За мене нічого не роби.'],['Поспитай мене','Чи справді я зрозумів тему','Постав мені 4 запитання за темою цієї домашки, по одному.']]};
 if(!c){const r=C.today();return{h:'Сьогодні',q:'Мої завдання на сьогодні:\n'+r.map(t=>`- ${t.t}, ${t.m} хв${t.ok?' (зроблено)':''}`).join('\n')+'\n'+Hw.brief(),th:'',it:[['Проведи мене через день','Почнемо з першого незробленого','Почни зі мною перше незроблене завдання.'],['Мало часу','Що встигнути найважливіше','Спитай, скільки в мене є хвилин, і скажи, що зробити насамперед.'],['Поспитай мене','Коротка перевірка пройденого','Постав мені 5 коротких запитань за темами цих завдань, по одному.']]}}
 const x=c.x,lap=c.l.tr==='lap',it=[c.l.tx?['Обговорімо розділ','Запитання за прочитаним, по одному','Я прочитав цей розділ. Обговори його зі мною: став запитання за прочитаним, по одному.']:['Проходь зі мною','Крок за кроком, із запитаннями',lap?'Пройди зі мною цей крок проєкту від початку до кінця.':'Пройди зі мною цей урок і вправи від початку.']];
 if(x)it.push(['Дай підказку','Лише одну, без відповіді','Дай одну підказку до цієї вправи.']);
 if(x&&c.v)it.push(['Перевір, що я написав','Знайде помилку й пояснить','Перевір мою відповідь і поясни, що не так або що можна краще.']);
 it.push(['Поясни простіше','З прикладом із життя','Поясни цю тему інакше, з прикладом із життя.'],['Поспитай мене','Чи справді я зрозумів','Постав мені 3 запитання за темою, по одному, і скажи, що повторити.']);
 return{h:x?`${c.l.t}. Вправа ${c.i+1}`:c.l.t,q:[les(c),task(c),work(c)].filter(Boolean).join('\n\n'),th:theory(c.l),it}}
const text=(m,a,th)=>[RULE,m.q,th?m.th:'','Моє прохання: '+a].filter(Boolean).join('\n\n');
// адреса не може бути надто довгою: спершу забираємо теорію, потім лишаємо все в буфері
function url(m,a){for(const th of[1,0]){const u='https://claude.ai/new?q='+encodeURIComponent(text(m,a,th));if(u.length<MAX)return u}return'https://claude.ai/new'}
let m;
// у версії всередині Claude замість цього меню працює живий ментор (live.js)
function open(force){if(typeof Live!=='undefined'&&force!==1)return Live.open();m=menu();document.activeElement?.blur();$('mb').innerHTML=`<div><h2 id="mh">Ментор</h2><p class="mut">${C.esc(m.h)}</p></div>${navigator.onLine?'':'<p class="note">Немає інтернету. Ментор відповість, коли він з’явиться.</p>'}<ul class="ls">${m.it.map((q,i)=>`<li><a class="lk" data-i="${i}" target="_blank" rel="noopener" href="${C.esc(url(m,q[2]))}"><span><b>${q[0]}</b><small>${q[1]}</small></span></a></li>`).join('')}</ul><label>Своє запитання<textarea id="mq" rows="2" placeholder="Наприклад: навіщо тут дужки?"></textarea></label><a class="btn" id="ms" data-i="q" target="_blank" rel="noopener" href="https://claude.ai/new">Спитати</a><p class="mut sm">Відкриється Claude з готовим запитом. Порожньо? Натисни й утримуй поле, потім «Вставити»: текст уже скопійовано.</p><button class="soft" id="mx">Закрити</button>`;$('md').showModal();$('md').scrollTop=0}
function init(c){C=c;$('mn').onclick=()=>open();const d=$('md');
 d.addEventListener('input',()=>$('ms').href=url(m,$('mq').value.trim()));
 d.addEventListener('click',e=>{if(e.target===d||e.target.closest('#mx'))return d.close();const a=e.target.closest('a[data-i]');if(!a)return;
  const own=a.dataset.i==='q',t=own?$('mq').value.trim():m.it[a.dataset.i][2];if(!t){e.preventDefault();$('mq').focus();return}
  C.copy(text(m,t,1),'Запит скопійовано. Встав його, якщо поле в Claude порожнє.');d.close()});
 addEventListener('hashchange',()=>d.open&&d.close())}
const place=v=>{$('mn').hidden=!v||typeof Live!=='undefined'&&Live.on()};
const info=()=>{const t=C.today();return`Пройдено уроків: ${Logic.passed(C.S).size}. Сьогодні зроблено ${t.filter(x=>x.ok).length} з ${t.length} завдань. ${Hw.brief()}`};
return{init,open,place,menu,text,url,info}})();
