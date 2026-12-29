// Перевірка вправ. JavaScript без сторінки виконується в окремому потоці (вічний цикл можна зупинити), HTML і DOM у закритій рамці.
const Runner=(()=>{
const ERR={SyntaxError:'Код записано неправильно. Перевір дужки, коми й лапки.',ReferenceError:'Такої змінної немає. Перевір назву, чи немає одруківки.',TypeError:'Дія не підходить до цього значення. Часто це null або undefined.',RangeError:'Значення за межами. Можливо, функція нескінченно викликає сама себе.'};
const nice=e=>({n:e?.name||'Помилка',m:String(e?.message||e)});
const HELP=`const logs=[];const fmt=x=>{try{return typeof x==='string'?x:x instanceof Map?'Map('+JSON.stringify([...x])+')':x instanceof Set?'Set('+JSON.stringify([...x])+')':typeof x==='function'?'ƒ':x===undefined?'undefined':JSON.stringify(x)}catch{return String(x)}};
const log=(...a)=>{if(logs.length<40)logs.push(a.map(fmt).join(' '))};const con={log,info:log,warn:log,error:log,table:log,debug:log};
const mem={};const ls={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]},clear:()=>{for(const k in mem)delete mem[k]}};
const net=async u=>/parts\\.json$/.test(u)?{ok:true,status:200,json:async()=>[{no:101,name:'Арка'},{no:102,name:'Болт'}]}:{ok:false,status:404,json:async()=>{throw new Error('Немає даних')}};
const err=e=>({n:e&&e.name||'Error',m:String(e&&e.message||e)});
async function go(code,tests){const P=['console','localStorage','fetch','prompt','alert','SRC'];
 try{new Function(...P,'"use strict";'+code)}catch(e){return{logs,error:err(e),res:[]}}
 let fns;try{fns=new Function(...P,'"use strict";'+code+'\\n;return ['+tests.map(t=>'()=>('+t[1]+')').join(',')+']')(con,ls,net,()=>null,log,code)}catch(e){return{logs,error:err(e),res:[]}}
 if(!Array.isArray(fns))return{logs,error:{n:'SyntaxError',m:'return поза функцією'},res:[]};
 const res=[];for(const f of fns){try{res.push({ok:(await f())===true})}catch(e){res.push({ok:false,e:err(e)})}}
 return{logs,res}}`;
let wurl=null;
function worker(code,tests){return new Promise(done=>{wurl??=URL.createObjectURL(new Blob([HELP+';onmessage=async e=>{postMessage(await go(e.data.code,e.data.tests))}'],{type:'text/javascript'}));
 const w=new Worker(wurl),t=setTimeout(()=>{w.terminate();done({logs:[],res:[],error:{n:'Час вийшов',m:'Код працює надто довго. Найчастіше це вічний цикл: перевір умову й крок.'}})},3500);
 w.onmessage=e=>{clearTimeout(t);w.terminate();done(e.data)};w.onerror=e=>{clearTimeout(t);w.terminate();done({logs:[],res:[],error:{n:'Error',m:e.message}})};w.postMessage({code,tests})})}
// вічний цикл у рамці зупинив би всю програму, тому в кожен цикл вставляємо лічильник
function guard(c){let o='',i=0;const skip=j=>{const q=c[j];if(q==='"'||q==="'"||q==='`'){for(j++;j<c.length&&c[j]!==q;j++)if(c[j]==='\\')j++;return j+1}
  if(q==='/'&&c[j+1]==='/'){while(j<c.length&&c[j]!=='\n')j++;return j}if(q==='/'&&c[j+1]==='*'){j=c.indexOf('*/',j+2);return j<0?c.length:j+2}return 0};
 while(i<c.length){const s=skip(i);if(s){o+=c.slice(i,s);i=s;continue}
  const m=/^(for|while|do)\b/.exec(c.slice(i,i+6));if(!m||/[\w$.]/.test(c[i-1]||'')){o+=c[i++];continue}
  let j=i+m[0].length;if(m[1]!=='do'){while(j<c.length&&c[j]!=='(')j++;let k=0;while(j<c.length){const t=skip(j);if(t){j=t;continue}if(c[j]==='(')k++;if(c[j]===')'&&!--k){j++;break}j++}}
  while(/\s/.test(c[j]||''))j++;if(c[j]==='{'){o+=c.slice(i,j+1)+'__g();';i=j+1}else{o+=c.slice(i,j);i=j}}
 return o}
const js=s=>JSON.stringify(s).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,'');
let seq=0;
const doc=(id,html,code,src,tests)=>{const boot=code==null?`const run=async()=>{const res=[];for(const t of T){try{res.push({ok:(await new Function('SRC','return ('+t[1]+')')(SRC))===true})}catch(e){res.push({ok:false})}}return{logs,res}}`:`const run=()=>go(CODE,T)`;
 return `<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html{font:16px/1.4 system-ui,sans-serif;color:#14202b;background:#fff}body{margin:12px}</style><script>{${HELP}
const SRC=${js(src)},CODE=${js(code==null?null:guard(code))},T=${js(tests)};${boot}
const h=()=>parent.postMessage({id:${js(id)},h:document.documentElement.scrollHeight},'*');
let n=0;window.__g=()=>{if(!n++)Promise.resolve().then(()=>{n=0});if(n>1e6)throw new RangeError('Вічний цикл')};
addEventListener('submit',e=>{if(e.isTrusted)e.preventDefault()});addEventListener('click',e=>{if(e.isTrusted&&e.target.closest?.('a'))e.preventDefault()});
const fin=async()=>{h();const r=await run();h();parent.postMessage({id:${js(id)},r},'*');new ResizeObserver(h).observe(document.documentElement)};let k=0;const wt=()=>document.documentElement.offsetWidth&&innerWidth||k++>40?fin():setTimeout(wt,25);addEventListener('load',()=>setTimeout(wt,0))}<\/script></head><body>${html}</body></html>`};
// Дві рамки: одна показує сторінку, друга, невидима й завжди в межах екрана, перевіряє.
// Рамку поза екраном браузер присипляє: у неї немає розмірів, і перевірка не дочекалась би відповіді.
// Щоразу нові рамки: інакше кожен запуск додає крок в історію, і «Назад» перестає працювати.
function page(old,html,code,src,tests,only){const W=old.offsetWidth||343,a='r'+(++seq),frame=old.cloneNode(false);frame.removeAttribute('srcdoc');
 const hs=e=>{if(!frame.isConnected)return removeEventListener('message',hs);if(e.data?.id===a&&e.source===frame.contentWindow&&e.data.h)frame.style.height=Math.max(90,Math.min(440,e.data.h+4))+'px'};addEventListener('message',hs);
 frame.srcdoc=doc(a,html,code,src,tests);old.replaceWith(frame);if(only)return Promise.resolve(null);
 return new Promise(done=>{const b='r'+(++seq),q=document.createElement('iframe');let end=0;q.setAttribute('sandbox',old.getAttribute('sandbox')||'allow-scripts');q.title='Перевірка';q.tabIndex=-1;q.setAttribute('aria-hidden','true');q.style.cssText=`position:fixed;left:0;top:0;width:${W}px;height:300px;border:0;opacity:0;pointer-events:none;z-index:-1`;
  const fin=x=>{if(end)return;end=1;clearTimeout(t);removeEventListener('message',on);q.remove();done(x)};
  const on=e=>{if(e.data?.id===b&&e.source===q.contentWindow&&e.data.r)fin(e.data.r)};
  const t=setTimeout(()=>fin({logs:[],res:[],error:{n:'Сторінка не склалася',m:'Перевір, чи закриті теги, дужки } у style та лапки.'}}),5000);
  addEventListener('message',on);q.srcdoc=doc(b,html,code,src,tests);document.body.append(q)})}
// ex: вправа; code: що написав учень
// only: лише показати сторінку, без перевірки
const check=(ex,code,frame,only)=>ex.k==='html'?page(frame,code,null,code,ex.t,only):ex.html?page(frame,ex.html,code,code,ex.t,only):worker(code,ex.t);
// пісочниця: сторінка з трьох частин, наживо; журнал приходить через on(рядок)
let lv=0;function live(old,{h,c,j},on){const id='v'+(++lv),frame=old.cloneNode(false);frame.removeAttribute('srcdoc');const lis=e=>{if(!frame.isConnected)return removeEventListener('message',lis);if(e.source===frame.contentWindow&&e.data?.id===id)on(e.data.m,e.data.bad)};addEventListener('message',lis);
 frame.srcdoc=`<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html{font:16px/1.4 system-ui,sans-serif;color:#14202b;background:#fff}</style><style>${c}</style><script>{${HELP}
const S=(m,bad)=>parent.postMessage({id:'${id}',m,bad},'*');for(const k of ['log','info','warn','error'])console[k]=(...a)=>S(a.map(fmt).join(' '),k==='error');addEventListener('error',e=>S(e.message,true));addEventListener('unhandledrejection',e=>S(String(e.reason),true));
let n=0;window.__g=()=>{if(!n++)Promise.resolve().then(()=>{n=0});if(n>1e6)throw new RangeError('Вічний цикл')};try{localStorage}catch{Object.defineProperty(window,'localStorage',{value:ls})}
addEventListener('submit',e=>e.preventDefault());addEventListener('click',e=>{const a=e.target.closest?.('a');if(a&&!/^#/.test(a.getAttribute('href')||'#'))e.preventDefault()})}<\/script></head><body>${h}<script>${guard(j).replace(/<\/script/gi,'<\\/script')}<\/script></body></html>`;old.replaceWith(frame);return frame}
// відповіді, які вписують: пробіли, лапки й тире з телефона приводимо до звичайних
const plain=s=>String(s).replace(/[“”„«»]/g,'"').replace(/[‘’ʼ]/g,"'").replace(/—/g,'--').replace(/\s+/g,' ').trim();
const EXP=[["let's",'let us'],["can't",'cannot'],['can not','cannot'],["won't",'will not'],["n't",' not'],["'m",' am'],["'re",' are'],["'ll",' will'],["'ve",' have'],["'d",' would'],["what's",'what is'],["where's",'where is'],["it's",'it is'],["that's",'that is'],["he's",'he is'],["she's",'she is'],["there's",'there is'],["who's",'who is'],["how's",'how is'],["'s",' is']];
const eng=s=>{let t=plain(s).toLowerCase().replace(/--/g,' ').replace(/[.,!?;:"()]/g,' ');for(const[a,b]of EXP)t=t.replaceAll(a,b);return t.replace(/\s+/g,' ').trim()};
// «(a|b)» в англійському взірці означає будь-який із варіантів
const VC=new Map,vr=a=>{if(typeof a!=='string'||!a.includes('|'))return[a];let r=VC.get(a);if(!r){r=[''];for(const p of a.split(/(\([^()]*\))/)){const o=/^\(.*\|.*\)$/.test(p)?p.slice(1,-1).split('|'):[p];r=r.flatMap(x=>o.map(y=>x+y))}VC.set(a,r=[...new Set(r.map(eng))])}return r};
const typed=(ex,v)=>ex.en?ex.a.some(a=>vr(a).some(b=>eng(b)===eng(v))):ex.a.some(a=>a instanceof RegExp?a.test(plain(v)):plain(a).toLowerCase()===plain(v).toLowerCase());
return{check,live,typed,plain,eng,vr,ERR,nice}})();
if(typeof module!=='undefined')module.exports=Runner;
