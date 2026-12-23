// Робот на сітці: учень пише код, робот їде. Карта з рядків: > v < ^ старт і напрям, # стіна, B коробка, G зарядка, . підлога.
const Bot=(()=>{
const SIM=`const DX=[1,0,-1,0],DY=[0,1,0,-1],MAXS=900;
function sim(code,rows){const w=rows[0].length,h=rows.length,B=new Set(),T=[],logs=[];let x=0,y=0,d=0,gx=-1,gy=-1,n=0,q=0,err=null;
 rows.forEach((r,j)=>[...r].forEach((c,i)=>{const k='>v<^'.indexOf(c);if(k>=0){x=i;y=j;d=k}if(c==='B')B.add(i+','+j);if(c==='G'){gx=i;gy=j}}));
 const free=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&rows[j][i]!=='#',add=t=>{T.push([t,x,y,d]);if(++n>MAXS)throw new RangeError('Робот зробив 900 дій і не закінчив. Схоже на вічний цикл.')},ask=()=>{if(++q>3e5)throw new RangeError('Робот стоїть і весь час питає. Схоже на вічний цикл.')};
 const api={forward(){const a=x+DX[d],b=y+DY[d];if(!free(a,b)){T.push(['bump',x,y,d]);throw new Error('Робот ударився: попереду стіна.')}x=a;y=b;add('go')},left(){d=(d+3)%4;add('turn')},right(){d=(d+1)%4;add('turn')},
  pick(){if(!B.delete(x+','+y)){T.push(['miss',x,y,d]);throw new Error('Тут немає коробки.')}add('pick')},wall(){ask();return!free(x+DX[d],y+DY[d])},box(){ask();return B.has(x+','+y)},goal(){ask();return x===gx&&y===gy}};
 const log=(...a)=>{if(logs.length<20)logs.push(a.map(v=>typeof v==='string'?v:JSON.stringify(v)).join(' '))};
 try{new Function(...Object.keys(api),'console','"use strict";'+code)(...Object.values(api),{log})}catch(e){err={n:e.name,m:String(e.message)}}
 const at=gx<0||(x===gx&&y===gy);return{T,logs,err,left:B.size,at,ok:!err&&!B.size&&at}}
onmessage=e=>postMessage(e.data.maps.map(m=>sim(e.data.code,m)))`;
let url=null;
const run=(code,maps)=>new Promise(done=>{url??=URL.createObjectURL(new Blob([SIM],{type:'text/javascript'}));const w=new Worker(url),t=setTimeout(()=>{w.terminate();done(maps.map(()=>({T:[],logs:[],err:{n:'Час вийшов',m:'Код працює без кінця. Перевір умову в while.'},left:1,at:false,ok:false})))},3000);
 w.onmessage=e=>{clearTimeout(t);w.terminate();done(e.data)};w.postMessage({code,maps})});
const S=40,K=typeof Art==='undefined'?{}:Art.K;
const start=rows=>{for(let j=0;j<rows.length;j++)for(let i=0;i<rows[0].length;i++){const k='>v<^'.indexOf(rows[j][i]);if(k>=0)return[i,j,k]}return[0,0,0]};
function board(rows){const w=rows[0].length,h=rows.length;let s='';
 rows.forEach((r,j)=>[...r].forEach((c,i)=>{const x=i*S,y=j*S;s+=c==='#'?`<rect x="${x+1}" y="${y+1}" width="${S-2}" height="${S-2}" rx="7" fill="var(--wl)"/>`:`<rect x="${x+1}" y="${y+1}" width="${S-2}" height="${S-2}" rx="7" fill="var(--fl)"/>`;
  if(c==='G')s+=`<rect x="${x+7}" y="${y+7}" width="${S-14}" height="${S-14}" rx="6" fill="${K.g}"/><path d="M${x+22} ${y+10}l-8 11h6l-3 9 9-12h-6z" fill="${K.y}"/>`;
  if(c==='B')s+=`<g data-b="${i},${j}"><rect x="${x+10}" y="${y+10}" width="${S-20}" height="${S-20}" rx="3" fill="${K.c}"/><path d="M${x+10} ${y+20}h20" stroke="#a8652c" stroke-width="3"/></g>`}));
 const[a,b,d]=start(rows);
 return`<svg class="brd" viewBox="0 0 ${w*S} ${h*S}" style="max-width:${Math.min(460,w*56)}px" role="img" aria-label="Карта ${w} на ${h}">${s}<g class="rb" style="transform:translate(${a*S+20}px,${b*S+20}px) rotate(${d*90}deg)"><rect x="-14" y="-13" width="28" height="26" rx="8" fill="${K.w}" stroke="${K.d}" stroke-width="2.500"/><rect x="2" y="-9" width="9" height="18" rx="4.500" fill="${K.d}"/><circle cx="7" cy="-4" r="2.200" fill="${K.s}"/><circle cx="7" cy="4" r="2.200" fill="${K.s}"/><rect x="-10" y="-5" width="8" height="10" rx="2" fill="${K.b}"/></g></svg>`}
// програти запис дій на карті; повертає функцію, що зупиняє показ
function play(el,rows,r,end){el.innerHTML=board(rows);const bot=el.querySelector('.rb');let i=0,ang=start(rows)[2]*90,ld=start(rows)[2],t;const ms=matchMedia('(prefers-reduced-motion:reduce)').matches?0:Math.max(45,Math.min(230,5200/(r.T.length||1)));bot.style.transition=`transform ${ms}ms linear`;
 const go=()=>{const s=r.T[i++];if(!s)return end?.();const[k,x,y,d]=s;let dd=(d-ld+4)%4;if(dd===3)dd=-1;ang+=dd*90;ld=d;bot.style.transform=`translate(${x*S+20}px,${y*S+20}px) rotate(${ang}deg)`;if(k==='pick')el.querySelector(`[data-b="${x},${y}"]`)?.setAttribute('opacity','0');if(k==='bump'||k==='miss'){bot.classList.add('hit');return setTimeout(()=>end?.(),350)}t=setTimeout(go,ms)};t=setTimeout(go,60);return()=>clearTimeout(t)}
const lines=c=>c.split('\n').filter(l=>l.trim()&&!/^\s*(\/\/|[}\])]*;?\s*$)/.test(l)).length;
// перевірка рівня: усі карти плюс умови на сам код
async function check(x,code){const runs=await run(code,x.maps),t=x.maps.map((m,i)=>[x.maps.length>1?`Карта ${i+1}`:'Робот дійшов і все зібрав',runs[i].ok]);if(x.need)for(const[n,re]of x.need)t.push([n,new RegExp(re).test(code)]);if(x.max)t.push([`Не більше ніж ${x.max} рядків коду`,lines(code)<=x.max]);return{runs,t,ok:t.every(q=>q[1])}}
return{run,board,play,check,lines,SIM}})();
if(typeof module!=='undefined')module.exports=Bot;
