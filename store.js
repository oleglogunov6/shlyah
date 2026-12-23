// Сховище в телефоні. Дані лежать у localStorage, інтернет не потрібен.
const Store=(()=>{
const K='shlyah-db',PK='shlyah-plan',OLD='shlyah-before-v3',E=()=>({days:{},items:{},marks:{},look:{},cards:{},notes:{},mine:{},road:{}});let D=E();const subs=[];
const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}},put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
D={...D,...(get(K)||{})};
const day=()=>{const t=new Date();return`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`};
/* Перехід на план з уроками. Прогрес, цілі, вода, їжа, сон і вигляд лишаються, міняються лише навчальні завдання. */
const PAST=['exam','git','html','words','theory','drill','memory','english','polish','read','check','idea','laptop0','laptop','projsat','projsun'];
function upgrade(){const p=get(PK);if(!p||p.v>=Lessons.VER)return;
 if(!localStorage.getItem(OLD))put(OLD,{plan:p,db:D});
 const old={};(p.tasks||[]).forEach(t=>old[t.id]=t);const keep=old.examday?[{...old.examday,solo:true,ord:-1}]:[];
 p.tasks=[...keep,...Lessons.TASKS.map(t=>({...t,from:old[t.id]?.from||day()}))];p.v=Lessons.VER;
 for(const id of PAST)delete D.items[id];
 put(K,D);put(PK,p)}
try{upgrade()}catch(e){console.error(e)}
const snap=c=>({docs:Object.keys(D[c]||{}).map(id=>({id,data:()=>D[c][id]})),metadata:{fromCache:false}});
const col=c=>({orderBy(){return this},limit(){return this},onSnapshot(f){subs.push([c,f]);setTimeout(()=>f(snap(c)),0);return()=>{}}});
const db={collection:col,doc:p=>({async set(d){const i=p.indexOf('/'),c=p.slice(0,i),id=p.slice(i+1);D[c]??={};D[c][id]=JSON.parse(JSON.stringify(d));put(K,D);subs.forEach(s=>s[0]===c&&s[1](snap(c)))}})};
window.claude={use:async n=>n==='db'?db:null};
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
 // нова версія встановилась: показуємо її, щойно програму відкриють знову
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had)return;const go=()=>{if(document.visibilityState==='hidden')location.reload()};document.addEventListener('visibilitychange',go)})}
const has=()=>!!localStorage.getItem(PK);
async function exp(){const f=new File([JSON.stringify({app:'shlyah',v:3,plan:get(PK),db:D})],`shlyah-${day()}.json`,{type:'application/json'});
 if(navigator.canShare?.({files:[f]})){try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return;throw e}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
let arm=0;
function pick(say){if(has()&&!arm){arm=1;setTimeout(()=>arm=0,6000);return say('Копія замінить увесь прогрес. Натисни ще раз, щоб обрати файл.')}
 arm=0;const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.style.display='none';document.body.append(i);
 i.onchange=async()=>{try{const x=JSON.parse(await i.files[0].text());if(x.app!=='shlyah'||!Array.isArray(x.plan?.tasks)||!Array.isArray(x.plan?.goals)||!x.db)throw 0;put(PK,x.plan);put(K,{...E(),...x.db});localStorage.removeItem(OLD);location.reload()}catch{say('Це не файл цієї програми. Обери свій план або копію.')}};i.click()}
return{has,exp,pick}})();
