// Сховище в телефоні: ті самі виклики, що й у версії Claude, але дані лежать у localStorage.
const Store=(()=>{
const K='shlyah-db',PK='shlyah-plan';let D={days:{},items:{},marks:{},look:{}};const subs=[];
try{D={...D,...JSON.parse(localStorage.getItem(K)||'{}')}}catch{}
const snap=c=>({docs:Object.keys(D[c]||{}).map(id=>({id,data:()=>D[c][id]})),metadata:{fromCache:false}});
const col=c=>({orderBy(){return this},limit(){return this},onSnapshot(f){subs.push([c,f]);setTimeout(()=>f(snap(c)),0);return()=>{}}});
const db={collection:col,doc:p=>({async set(d){const[c,id]=p.split('/');D[c][id]=JSON.parse(JSON.stringify(d));localStorage.setItem(K,JSON.stringify(D));subs.forEach(s=>s[0]===c&&s[1](snap(c)))}})};
window.claude={use:async n=>n==='db'?db:null};
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator&&location.protocol==='https:'||location.hostname==='localhost')navigator.serviceWorker?.register('sw.js').catch(()=>{});
const has=()=>!!localStorage.getItem(PK);
async function exp(){const t=new Date(),n=`shlyah-${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}.json`,f=new File([JSON.stringify({app:'shlyah',v:1,plan:JSON.parse(localStorage.getItem(PK)),db:D})],n,{type:'application/json'});
 if(navigator.canShare?.({files:[f]})){try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return;throw e}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
let arm=0;
function pick(say){if(has()&&!arm){arm=1;setTimeout(()=>arm=0,6000);return say('Копія замінить увесь прогрес. Натисни ще раз, щоб обрати файл.')}
 arm=0;const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.style.display='none';document.body.append(i);
 i.onchange=async()=>{try{const x=JSON.parse(await i.files[0].text());if(x.app!=='shlyah'||!Array.isArray(x.plan?.tasks)||!Array.isArray(x.plan?.goals)||!x.db)throw 0;localStorage.setItem(PK,JSON.stringify(x.plan));localStorage.setItem(K,JSON.stringify(x.db));location.reload()}catch{say('Це не файл цієї програми. Обери moi-plan.json або свою копію.')}};i.click()}
return{has,exp,pick}})();
