// Логіка програми: розклад, уроки, борги, серії, картки. Дати завжди місцеві, у вигляді YYYY-MM-DD.
const Logic=(()=>{
const WD=['Пн','Вт','Ср','Чт','Пт','Сб','Нд'];
const f=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dt=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const today=()=>f(new Date()),add=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return f(d)},dow=s=>(dt(s).getDay()+6)%7+1,monday=s=>add(s,1-dow(s));
// Особистий план лежить у пам'яті телефону, не в цьому файлі.
const PL=globalThis.PLAN||(()=>{try{return JSON.parse(localStorage.getItem('shlyah-plan'))||{}}catch{return{}}})();
const START=PL.start||'2026-12-22',T=PL.tasks||[],H=PL.habits||[],DG=PL.goals||[],YT=PL.yt||{};
const YEARS=['2027','2028','2029','2030','2031'];
const GR=[['2027a','2027, січень – березень','Січень – березень'],['2027b','2027, квітень – червень','Квітень – червень'],['2027c','2027, липень – вересень','Липень – вересень'],['2027d','2027, жовтень – грудень','Жовтень – грудень'],['2028','2028',''],['2029','2029',''],['2030','2030',''],['2031','2031','']];
const merge=(S,def,k)=>{const m={};def.forEach(x=>m[x.id]=x);for(const id in S.items)if(S.items[id].kind===k)m[id]={...m[id],...S.items[id],id};return Object.values(m).filter(x=>!x.del).sort((a,b)=>(a.ord??0)-(b.ord??0))};
const slots=t=>t.tracks?{...t,tracks:[...new Set([...t.tracks,...Object.keys(LS().TR).filter(k=>LS().TR[k].slot===t.id)])]}:t;
const tasks=S=>merge(S,T,'task').map(slots),goals=S=>merge(S,DG,'goal'),habits=S=>merge(S,H,'habit');

/* ---- вихідні: державні свята Польщі, пауза, яку поставив сам ---- */
const easter=y=>{const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,g=Math.floor((8*b+13)/25),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return`${y}-${String(Math.floor(n/31)).padStart(2,'0')}-${String(n%31+1).padStart(2,'0')}`};
const FIX=['01-01','01-06','05-01','05-03','08-15','11-01','11-11','12-24','12-25','12-26'],HM={};
const holiday=d=>{const y=d.slice(0,4);if(!HM[y]){const e=easter(+y);HM[y]=new Set([e,add(e,1),add(e,60)])}return FIX.includes(d.slice(5))||HM[y].has(d)};
const paused=(S,d)=>{const p=S.look?.pause;return!!(p?.from&&p.to&&d>=p.from&&d<=p.to)};
const rest=(S,d)=>holiday(d)||paused(S,d);

/* ---- курси: заняття й домашка. co/<курс>: розклад і теми, hw/<id>: завдання по кроках, позначки кроків лежать у marks як h:<id> ---- */
const CN={fs:'Full Stack',en:'Англійська'},CT={fs:'Курс Full Stack',en:'Курс англійської'},SWAP={fs:['web'],en:['en']};
const maxd=(a,b)=>a>b?a:b,diff=(a,b)=>Math.round((dt(a)-dt(b))/864e5);
let rev=0,HC={};const bump=()=>{rev++};
// те саме питання ставимо сотні разів за один показ: відповідь пам'ятаємо, поки дані не змінились
const memo=(S,k,f)=>{if(HC.rev!==rev||HC.a!==S.days||HC.b!==S.marks||HC.c!==S.hw||HC.d!==S.co||HC.e!==S.look||HC.f!==S.items||HC.l!==LS().rev)HC={rev,a:S.days,b:S.marks,c:S.hw,d:S.co,e:S.look,f:S.items,l:LS().rev,m:new Map()};if(!HC.m.has(k))HC.m.set(k,f());return HC.m.get(k)};
const course=(S,k)=>memo(S,'co'+k,()=>{const c=S.co?.[k],u=S.look?.courses?.[k];if(u?!u.on:!c)return null;return{k,t:CN[k]||k,...c,days:u?.days||c?.days||[],time:u?.time||c?.time||'',mins:+u?.mins||+c?.mins||90,from:u?.from||c?.from||'',cl:(Array.isArray(c?.cl)?c.cl:[]).filter(x=>x&&typeof x==='object')}});
const courses=S=>[...new Set([...Object.keys(CN),...Object.keys(S.co||{})])].map(k=>course(S,k)).filter(Boolean);
// календар курсу: спершу точні дати з кабінету, далі за днями тижня, з номером і темою заняття
const cal=(S,c)=>memo(S,'cal'+c.k,()=>{const m=new Map(),D=c.cl.filter(x=>x.d);for(const x of D)m.set(x.d,x);if(!c.days.length)return m;
 const last=D.reduce((a,x)=>x.d>a?x.d:a,'');let d=last?add(last,1):c.from||START,n=D.reduce((a,x)=>!x.off&&x.n>a?x.n:a,0);
 for(let i=0;i<500&&!(c.total&&n>=c.total);i++,d=add(d,1))if(c.days.includes(dow(d))&&(last||!holiday(d)))m.set(d,{...(last&&c.cl.find(x=>!x.d&&x.n===n+1)),n:last?++n:0,d});return m});
const clsOn=(S,c,d)=>{const z=cal(S,c).get(d);return z&&!z.off?z:null};
const classes=(S,d)=>paused(S,d)?[]:courses(S).flatMap(c=>{const z=clsOn(S,c,d);return z&&z.s!=='missed'?[{id:'c-'+c.k,kind:'task',type:'class',co:c.k,title:c.t+': заняття',mins:c.mins,note:[c.time&&`Початок о ${c.time}`,z.t].filter(Boolean).join('. '),place:'home',nodebt:true,ok:z.s==='done'}]:[]});
// найближчі заняття курсу; h: котра година, щоб сьогоднішнє, яке вже минуло, не рахувалось
const coming=(S,c,d,n=1,h=null)=>{const o=[];for(let i=0;i<35&&o.length<n;i++){const x=add(d,i),z=clsOn(S,c,x);if(!z||z.s||paused(S,x)||(!i&&h!=null&&c.time&&h>+c.time.slice(0,2)+ +c.time.slice(3)/60+c.mins/60))continue;o.push({...z,d:x,time:c.time,c:c.k})}return o};
const dueD=h=>(h.due||'').slice(0,10),lsm=s=>+s.m||(s.l?lm(s.l):0)||10;
// усі домашки зі станом: ck дні, коли зроблено кроки, sent день здачі. Ключ кроку: його id або номер
const hws=S=>memo(S,'hws',()=>Object.entries(S.hw||{}).filter(([,h])=>h&&!h.del&&h.t).map(([id,h])=>{const m=S.marks?.['h:'+id]||{};return{...h,id,due:h.due||'',st:(Array.isArray(h.st)?h.st:[]).map((s,i)=>s&&{...s,key:String(s.id||i)}).filter(s=>s&&(s.t||LS().by[s.l])),ck:m.ck||{},chkd:m.chk||{},sent:m.done||h.sent||(h.pt!=null?dueD(h)||h.at||'2000-01-01':'')}}).sort((a,b)=>(a.due||'9')<(b.due||'9')?-1:1));
const hwOf=(S,id)=>hws(S).find(h=>h.id===id);
const steps=(S,h)=>memo(S,'st'+h.id,()=>{const m=passed(S);return h.st.map(s=>({...s,l:LS().by[s.l]?s.l:'',m:lsm(s),dn:s.k==='send'?h.sent:s.l&&m.get(s.l)||h.ck[s.key]||''}))});
// у плані дня домашка живе від дня, коли прийшла, до здачі, а прострочена ще три дні
const hwOpen=(h,d)=>d>=(h.in||h.at||d)&&(!h.sent||h.sent>=d)&&(!h.due||d<=add(dueD(h),3));
// скільки кроків припадає на день: ділимо порівну між вільними днями, щоб закінчити за день до здачі
function share(S,L,h,d,home){const all=steps(S,h).filter(s=>!s.opt&&(s.p==='home')===home&&(h.sent?s.dn===d:!s.dn||s.dn>=d));if(!all.length)return null;
 const end=maxd(d,h.due?add(dueD(h),-1):add(d,3)),free=x=>!rest(S,x)&&!solo(L,x)&&(!home||!classes(S,x).length);let n=0,later=0;for(let x=d;x<=end;x=add(x,1))if(free(x)){n++;if(x>d)later++}
 if(home&&!h.sent&&!free(d)&&later)return null;
 const did=all.filter(s=>s.dn===d),todo=all.filter(s=>s.dn!==d),goal=all.reduce((a,s)=>a+s.m,0)/Math.max(1,n),next=[];let sum=did.reduce((a,s)=>a+s.m,0);
 for(const s of todo){if(sum&&sum+s.m/2>goal)break;next.push(s);sum+=s.m}
 return{did,next,m:sum,full:!next.length}}
const hwTasks=(S,L,d)=>memo(S,'ht'+d,()=>rest(S,d)||solo(L,d)?[]:hws(S).filter(h=>hwOpen(h,d)).flatMap(h=>[false,true].flatMap(home=>{const p=share(S,L,h,d,home);return p?[{id:(home?'H-':'h-')+h.id,kind:'task',type:'hw',hw:h.id,co:h.c,title:h.t,place:home?'home':'shift',nodebt:true,mins:p.m,did:p.did,next:p.next,full:p.full}]:[]})));
// звичайний урок поступається домашці з того самого, якщо її порція не менша за дві третини його часу
const swapped=(S,L,d)=>memo(S,'sw'+d,()=>{const o={};for(const t of hwTasks(S,L,d))for(const k of t.place==='home'?['lap']:hwOf(S,t.hw)?.rp||SWAP[t.co]||[])o[k]=(o[k]||0)+t.mins;return o});
const hwLes=(S,d)=>memo(S,'hl'+d,()=>new Set(hws(S).filter(h=>hwOpen(h,d)).flatMap(h=>h.st.map(s=>s.l).filter(Boolean))));
// чого чекають курси: уроки до найближчого заняття, потім закріпити минулі, потім наступні заняття
const need=(S,d)=>memo(S,'nd'+d,()=>{const m=passed(S),o=[],C=courses(S),put=a=>(a||[]).forEach(i=>{if(!m.has(i)&&!o.includes(i)&&LS().by[i])o.push(i)});
 const nx=C.flatMap(c=>coming(S,c,d,3).map((x,i)=>({...x,i}))).filter(x=>diff(x.d,d)<=10).sort((a,b)=>a.i-b.i||(a.d<b.d?-1:1));nx.filter(x=>!x.i).forEach(x=>put(x.l));for(const c of C)put(c.cl.filter(x=>x.d&&x.d<d&&!x.off).slice(-4).flatMap(x=>x.l||[]));nx.forEach(x=>put(x.l));return o});
const fsOn=(S,d)=>hws(S).some(h=>h.c==='fs'&&!h.sent&&hwOpen(h,d));

/* ---- що заплановано на день ---- */
const inDate=(t,d)=>t.days.includes(dow(d))&&(!t.from||d>=t.from)&&(!t.to||d<=t.to);
const solo=(L,d)=>L.some(t=>t.solo&&inDate(t,d));
const on=(S,L,t,d)=>{if(d<START||rest(S,d)||!inDate(t,d))return false;
 if(solo(L,d)&&!t.solo&&t.type!=='cards')return false;               // день іспиту: більше нічого
 if(t.tracks?.includes('lap')&&(d.slice(5)==='12-31'||solo(L,add(d,1))||classes(S,d).length))return false; // вечір зайнятий
 if(t.tracks&&S.days[d]?.done?.[t.id]==null){const w=swapped(S,L,d);if(t.tracks.some(k=>w[k]>=t.mins*.6))return false}   // сьогодні замість цього уроку домашка
 return true};
const list=(S,L,d)=>[...(d<START?[]:hwTasks(S,L,d)),...L.filter(t=>on(S,L,t,d)),...classes(S,d)],isDone=(t,done)=>done[t.id]!=null||!!t.full||!!t.ok;
const HARD={id:'hard',type:'hard',title:'Мінімум: картки або один урок',mins:15,m:15,note:'15 хвилин і спати',place:'shift'};
const active=x=>!!x&&(Object.keys(x.done||{}).length>0||(x.les||[]).length>0);
// попередній день, на який щось було заплановано
const before=(S,L,d)=>{for(let i=1;i<=30;i++){const p=add(d,-i);if(p<START)return null;if(list(S,L,p).some(t=>!t.nodebt))return p}return null};
// два порожні робочі дні поспіль: борги згорають, повертаємось без покарання
const fresh=(S,L,d)=>{const a=before(S,L,d),b=a&&before(S,L,a);return!!(a&&b&&!active(S.days[a])&&!active(S.days[b]))};
const missed=(S,L,t,d)=>{if(t.nodebt||t.type)return false;for(let i=1;i<=10;i++){const p=add(d,-i);if(p<START)return false;if(!on(S,L,t,p))continue;const x=S.days[p];return!(x?.mode==='hard'?x.done?.hard!=null:x?.done?.[t.id]!=null)}return false};

/* ---- уроки ---- */
const LS=()=>typeof Lessons==='undefined'?{TR:{},by:{},cards:()=>[]}:Lessons;
// урок -> дата, коли пройдений уперше
const passed=S=>{const m=new Map();for(const d of Object.keys(S.days).sort())for(const id of S.days[d].les||[])if(!m.has(id))m.set(id,d);return m};
// спершу те, чого чекають курси, потім робота з помилок, далі за порядком
const queue=(t,m,S,d=today())=>{const N=S?need(S,d):[],X=S?hwLes(S,d):new Set(),k=l=>{const i=N.indexOf(l.id);return i>=0?i:l.now?500:1000};return(t.tracks||[]).flatMap(k=>LS().TR[k]?.l||[]).filter(l=>!m.has(l.id)&&!X.has(l.id)).map((l,i)=>[k(l),i,l]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2])};
// скільки уроків вміщується в час завдання: короткі беремо по два-три
const fits=(q,m,has)=>{let n=0;for(const l of q){const x=lm(l.id);if((n||has)&&x>m*1.2)break;n++;m-=x;if(m<5)break}return n};

// day: {list, done, hard, fresh}. Кожне завдання: m хвилин сьогодні, debt, need скільки уроків, next які саме.
function plan(S,d){const x=S.days[d]||{},done={...x.done},L=tasks(S),base=list(S,L,d);
 if(x.mode==='hard'&&base.length)return{list:[HARD],done,hard:true,fresh:false};
 for(const t of base)if(done[t.id]==null&&(t.full||t.ok))done[t.id]=t.mins;
 const re=fresh(S,L,d),m=passed(S);let n=0;
 const out=base.map(t=>{const debt=!re&&n<2&&missed(S,L,t,d);if(debt)n++;
  const r={...t,debt,m:t.mins+(debt?Math.min(30,t.mins):0)};
  if(t.tracks){const X=hwLes(S,d),mine=(x.les||[]).filter(i=>!x.bl?.includes(i)&&!X.has(i)&&t.tracks.includes(LS().by[i]?.tr));const q=done[t.id]!=null?[]:queue(t,m,S,d);r.did=mine;const n=t.one?1:mine.length+fits(q,r.m-mine.reduce((a,i)=>a+lm(i),0),mine.length);r.need=done[t.id]!=null?Math.max(1,mine.length):Math.max(1,Math.min(Math.max(debt&&!t.one?2:1,n),mine.length+q.length));r.next=q.slice(0,Math.max(1,r.need-mine.length))}
  return r}).filter(t=>t.type!=='cards'||done[t.id]!=null||(d===today()&&due(S,d,m).length>0));
 return{list:out,done,hard:false,fresh:re}}
/* ---- запис дня: кожна функція повертає нову копію, зберігає її вже екран ---- */
const copy=(S,d)=>{const x=S.days[d]||{};return{date:d,done:{...x.done},mode:x.mode||'',hab:{...x.hab},water:x.water||0,les:[...(x.les||[])],bl:[...(x.bl||[])],pm:{...x.pm}}};
// домашка: порцію дня закрито, коли зроблено всі її кроки
function settleHw(S,n){const X={...S,days:{...S.days,[n.date]:n}},O=new Set(hws(X).map(h=>h.id));for(const k in n.done)if(/^[hH]-/.test(k)&&O.has(k.slice(2)))delete n.done[k];for(const k in n.pm)if(/^[hH]-/.test(k))delete n.pm[k];
 for(const t of hwTasks(X,tasks(S),n.date)){const m=t.did.reduce((a,s)=>a+s.m,0);if(t.full)n.done[t.id]=m;else if(m)n.pm[t.id]=m}return n}
// відмітити кроки домашки або зняти відмітку: повертає, що треба зберегти, [[колекція, id, дані], …]
function hwMark(S,d,id,keys,on){const h=hwOf(S,id);if(!h)return[];const m={...S.marks?.['h:'+id],at:d},P=steps(S,h),D=new Map(),X={...S,days:{...S.days},marks:{...S.marks}},day=x=>{if(!D.has(x))D.set(x,copy(X,x));return D.get(x)};m.ck={...m.ck};day(d);
 for(const s of P.filter(s=>keys.includes(s.key))){if(s.dn)day(s.dn);
  if(s.k==='send'){if(on)m.done=d;else delete m.done}
  else if(s.l){if(on){if(!s.dn)day(d).les.push(s.l)}else if(s.dn){const n=day(s.dn);n.les=n.les.filter(x=>x!==s.l);n.bl=n.bl.filter(x=>x!==s.l);delete m.ck[s.key]}}
  else if(on)m.ck[s.key]??=d;else delete m.ck[s.key]}
 X.marks['h:'+id]=m;for(const[x,n]of D)X.days[x]=n;const out=[['marks','h:'+id,m]];for(const[x,n]of D){settleHw({...X,days:{...X.days}},n);if(n.mode==='hard'&&on&&x===d)n.done.hard??=HARD.m;out.push(['days',x,n])}return out}
// скільки уроків завдання вже зроблено: досить, то закриваємо, ні, то рахуємо хвилини частково
function settle(n,t){const w=n.les.filter(i=>!n.bl.includes(i)&&t.tracks.includes(LS().by[i]?.tr));delete n.pm[t.id];if(w.length>=t.need)n.done[t.id]=t.m;else if(w.length)n.pm[t.id]=w.reduce((a,i)=>a+lm(i),0)}
// кружок біля завдання: закриває його разом з уроками, повторний дотик усе повертає
function tick(S,d,id){const t=plan(S,d).list.find(x=>x.id===id),n=copy(S,d);if(!t)return n;
 delete n.pm[id];if(n.done[id]!=null){delete n.done[id];if(t.tracks)n.les=n.les.filter(i=>!t.did.includes(i))}
 else{n.done[id]=t.m;if(t.tracks)n.les.push(...t.next.map(l=>l.id))}return n}
// урок закінчено: рахується в завдання дня, а понад план іде в додаткове
function finish(S,d,id){const n=copy(S,d),l=LS().by[id],r=plan(S,d);if(!l||n.les.includes(id))return n;n.les.push(id);
 if(r.hard){if(n.done.hard==null)n.done.hard=HARD.m;else n.bl.push(id);return n}
 if(hwLes(S,d).has(id))return settleHw(S,n);
 const t=r.list.find(t=>t.tracks?.includes(l.tr));if(t&&n.done[t.id]==null)settle(n,t);else n.bl.push(id);return n}
function unfinish(S,id){const d=passed(S).get(id);if(!d)return null;const n=copy(S,d);n.les=n.les.filter(i=>i!==id);if(n.bl.includes(id)){n.bl=n.bl.filter(i=>i!==id);return n}
 if(n.mode==='hard'){if(!n.les.length)delete n.done.hard;return n}
 if(hwLes(S,d).has(id))return settleHw(S,n);
 const t=plan(S,d).list.find(t=>t.tracks?.includes(LS().by[id].tr));if(t){delete n.done[t.id];settle(n,t);delete n.done[t.id]}return n}
// усі картки на сьогодні пройдено
function cardsDone(S,d){const n=copy(S,d),r=plan(S,d);if(r.hard){n.done.hard??=HARD.m;return n}const t=r.list.find(t=>t.type==='cards');if(t)n.done[t.id]??=t.m;return n}
// важкий день і назад: зроблене не губиться
function mode(S,d){const n=copy(S,d);if(n.mode==='hard'){n.mode='';delete n.done.hard;for(const t of plan({...S,days:{...S.days,[d]:n}},d).list)if(t.tracks)settle(n,t)}
 else{if(active(n))n.done.hard=0;n.mode='hard'}return n}
function state(S,d){if(d<START)return'none';const x=S.days[d]||{},done=x.done||{};const L=tasks(S);let l=list(S,L,d);if(l.length)l=x.mode==='hard'?[HARD]:l.filter(t=>t.type!=='cards'||done[t.id]!=null);if(!l.length)return active(x)?'full':'rest';
 const n=l.filter(t=>isDone(t,done)).length;if(n===l.length)return'full';if(n||active(x))return'part';return d>=today()?'todo':'miss'}
const hardLeft=(S,d)=>{let n=2;const m=monday(d);for(let i=0;i<7;i++)if(S.days[add(m,i)]?.mode==='hard')n--;return Math.max(0,n)};
const lm=i=>LS().by[i]?.min||LS().TR[LS().by[i]?.tr]?.min||0,mins=x=>Object.values(x?.done||{}).reduce((a,v)=>a+(+v||0),0)+Object.entries(x?.pm||{}).reduce((a,[k,v])=>a+(x.done?.[k]!=null?0:v),0)+(x?.bl||[]).reduce((a,i)=>a+lm(i),0);
function stats(S){let run=0,best=0,min=0;const t=today(),L=tasks(S);for(let d=START;d<=t;d=add(d,1)){const k=state(S,d);if(k==='full'||(k==='part'&&mins(S.days[d])>=15))best=Math.max(best,++run);else if(k!=='rest'&&d!==t)run=0}   // серія живе від 15 хвилин на день
 for(const d in S.days)min+=mins(S.days[d]);
 let wd=0,wp=0;const m=monday(t);for(let i=0;i<7;i++){const d=add(m,i);if(d>=START)wp+=S.days[d]?.mode==='hard'?15:list(S,L,d).filter(x=>x.type!=='cards'||d>t||S.days[d]?.done?.[x.id]!=null).reduce((a,x)=>a+x.mins,0);wd+=mins(S.days[d])}
 return{streak:run,best,hours:Math.round(min/6)/10,wd,wp}}

// коли закінчиться кожен трек, якщо не пропускати
function forecast(S){const L=tasks(S),m=passed(S),out={},t0=today();for(const t of L.filter(t=>t.tracks)){const q=queue(t,m,S);let d=S.days[t0]?.done?.[t.id]!=null?add(t0,1):t0;for(let i=0;q.length&&i<900;i++,d=add(d,1))if(on(S,L,t,d)){const l=q.shift();if(!q.some(x=>x.tr===l.tr))out[l.tr]=d}}return out}

// план наперед: що буде кожного дня, якщо попередні зроблено. Показуємо в «Курсах», щоб було видно, як домашка й заняття рухають тиждень
function ahead(S,n=7){const X={...S,days:{...S.days},marks:{...S.marks}},o=[];let d=today();for(let i=0;i<n;i++,d=add(d,1)){const r=plan(X,d);o.push({d,list:r.list,done:r.done,rest:rest(S,d),due:hws(S).filter(h=>!h.sent&&dueD(h)===d)});const x=copy(X,d);
  for(const t of r.list){if(r.done[t.id]!=null)continue;if(t.type==='hw')for(const s of t.next){if(s.l)x.les.push(s.l);else{const k='h:'+t.hw,m=X.marks[k]||{};X.marks={...X.marks,[k]:s.k==='send'?{...m,done:d}:{...m,ck:{...m.ck,[s.key]:d}}}}}else if(t.tracks)x.les.push(...t.next.map(l=>l.id));x.done[t.id]=t.m}X.days={...X.days,[d]:x}}bump();return o}

/* ---- картки: інтервальне повторення ---- */
// перевірено на 90 днях плану: черга не росте, на день виходить 40–60 карток
const IV=[1,3,8,21,60,150];
const deck=(S,m=passed(S))=>{const o=[],put=(c,tr,d)=>{const s=S.cards?.[c.id];o.push({...c,tr,b:s?.b??0,l:s?.l??0,n:s?.n??0,due:s?.due??add(d,1)})};
 for(const[id,d]of m){const l=LS().by[id];if(l)for(const c of LS().cards(l))put(c,l.tr,d)}
 // власні картки й статті довідника, які взяв у колоду
 for(const id in S.mine||{}){const x=S.mine[id];if(x.del)continue;if(x.k==='card')put({id:'m:'+id,f:x.f,a:x.a,lang:x.lang||''},'m',x.at);else if(x.k==='tech'&&typeof Tech!=='undefined'&&Tech.E[x.ref])put(Tech.card({id:x.ref,...Tech.E[x.ref]}),'t',x.at)}
 return o};
const due=(S,d,m)=>deck(S,m).filter(c=>c.due<=d).sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:a.b-b.b);
// ok: 0 не знав, 1 знав, 2 легко
const grade=(c,ok,d)=>{const b=ok?Math.min(IV.length-1,c.b+ok):0;return{b,l:c.l+(ok?0:1),n:c.n+1,due:add(d,IV[b])}};
const LIM=60;
// вправи, які вийшли не з першого разу: повертаються через 1, 3 і 8 днів, поки не вийдуть одразу тричі
const fixes=(S,d,m=passed(S))=>{const o=[];for(const id in S.notes||{}){const er=S.notes[id]?.er,l=LS().by[id];if(!er||!l||!m.has(id))continue;for(const i in er){if(!er[i]||!l.x?.[i])continue;const c='x:'+id+':'+i,s=S.cards?.[c];if((s?.b??0)<3)o.push({c,id,i:+i,b:s?.b??0,l:s?.l??0,n:s?.n??0,due:s?.due??add(m.get(id),1)})}}return o.filter(x=>x.due<=d).sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:a.b-b.b)};

/* ---- вода: порція щогодини; мета = порція × кількість годин, але не більше 3,5 л ---- */
const WATER={ml:150,from:7,to:19};
const wset=S=>({...WATER,...(S.look?.water||{})});
const wgoal=S=>{const w=wset(S);return Math.min(3500,w.ml*Math.max(1,w.to-w.from+1))};
const wnext=(S,h)=>{const w=wset(S);return h<w.from?w.from:h<w.to?h+1:null};
const habDone=(S,d,id)=>{const x=S.days[d];return!!x?.hab?.[id]||(id==='h-water'&&(x?.water||0)>=wgoal(S))};

/* ---- звіт тижня ---- */
function report(S,d){const m=passed(S),a=add(d,-6),out=[],ds=Array.from({length:7},(_,i)=>add(a,i)),st=ds.map(x=>state(S,x)),work=st.filter(k=>k!=='rest'&&k!=='none'&&k!=='todo').length,full=st.filter(k=>k==='full').length,s=stats(S);
 out.push(`Звіт «Шлях»: ${nice(a)} – ${nice(d)}`,`Дні: ${full} з ${work} повністю. Серія зараз: ${s.streak}, найдовша: ${s.best}.`,`Хвилин за 7 днів: ${ds.reduce((q,x)=>q+mins(S.days[x]),0)}.`);
 const T=LS().TR;out.push('Уроки: '+Object.keys(T).map(k=>{const n=T[k].l.filter(l=>m.has(l.id)).length;return n?`${T[k].n} ${n}/${T[k].l.length}`:''}).filter(Boolean).join(', ')+'.');
 const dk=deck(S,m),weak=dk.filter(c=>c.l>=2).sort((x,y)=>y.l-x.l).slice(0,12);out.push(`Картки: у колоді ${dk.length}, міцно знаю ${dk.filter(c=>c.b>=3).length}.`);if(weak.length)out.push('Найважчі: '+weak.map(c=>c.f).join('; ')+'.');
 const wt=ds.map(x=>S.days[x]?.water||0).filter(Boolean);if(wt.length)out.push(`Вода: у середньому ${(wt.reduce((x,y)=>x+y,0)/wt.length/1000).toFixed(1).replace('.',',')} л. Сон від 7 годин: ${ds.filter(x=>habDone(S,x,'h-sleep')).length} з 7.`);
 const nt=Object.entries(S.notes||{}).filter(([,n])=>n.t&&n.d>=a&&n.d<=d).sort((x,y)=>x[1].d<y[1].d?-1:1);if(nt.length){out.push('','Мої пояснення своїми словами:');for(const[id,n]of nt)out.push(`- ${LS().by[id]?.t||id}: ${n.t}`)}
 const hq=hws(S),ho=hq.filter(h=>!h.sent&&hwOpen(h,d));if(hq.length)out.push('',`Домашки: здано ${hq.filter(h=>h.sent).length}, чекає ${ho.length}${ho.length?': '+ho.map(h=>`${CN[h.c]||h.c}, ${h.n||''} «${h.t}», здати до ${nice(dueD(h))}, кроків ${steps(S,h).filter(s=>s.dn&&!s.opt).length} з ${h.st.filter(s=>!s.opt).length}`).join('; '):''}.`);
 const nx=tasks(S).filter(t=>t.tracks).map(t=>queue(t,m,S)[0]).filter(Boolean).map(l=>l.t);if(nx.length)out.push('','Далі за планом: '+nx.join('; ')+'.');
 return out.join('\n')}

const pl=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c;
const nice=s=>dt(s).toLocaleDateString('uk',{day:'numeric',month:'long'}),long=s=>['Понеділок','Вівторок','Середа','Четвер','П’ятниця','Субота','Неділя'][dow(s)-1]+', '+nice(s);
const dn=a=>a.length===7?'щодня':a.join()==='1,2,3,4,5'?'пн–пт':a.join()==='1,2,3,4,5,6'?'пн–сб':a.join()==='1,2,3,4'?'пн–чт':a.map(i=>WD[i-1].toLowerCase()).join(', ');
return{bump,course,courses,cal,coming,hws,hwOf,hwMark,steps,hwOpen,hwLes,need,ahead,dueD,diff,isDone,lm,fixes,today,add,monday,dow,tasks,goals,habits,plan,state,stats,hardLeft,wset,wgoal,wnext,habDone,pl,nice,long,dn,WD,YEARS,YT,GR,START,holiday,rest,paused,classes,fsOn,passed,queue,deck,due,grade,report,mins,list,CN,CT,LIM,IV,forecast,copy,tick,finish,unfinish,cardsDone,mode}})();
if(typeof module!=='undefined')module.exports=Logic;
