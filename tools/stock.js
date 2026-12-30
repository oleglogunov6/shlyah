#!/usr/bin/env node
// Чого бракує курсу: темп, запас уроків, помилки, побажання, найближчі теми без уроків.
//   node tools/stock.js plan=файл days=файл notes=файл mine=файл road=файл lib=файл items=файл look=файл cards=файл chat=файл [bugs=файл] [--date=2027-01-03]
// Кожен файл це вивантаження колекції: по одному JSON-об'єкту {id, data} в рядку. Відсутню або порожню колекцію пропусти.
const fs=require('fs'),vm=require('vm'),path=require('path'),D=path.dirname(__dirname)+'/';
const arg={};let at='';for(const a of process.argv.slice(2)){if(a.startsWith('--date='))at=a.slice(7);else{const i=a.indexOf('=');if(i>0)arg[a.slice(0,i)]=a.slice(i+1)}}
const col=k=>{if(!arg[k]||!fs.existsSync(arg[k]))return{};const o={};for(const s of fs.readFileSync(arg[k],'utf8').split('\n')){const i=s.indexOf('{');if(i<0)continue;try{const x=JSON.parse(s.slice(i));if(x&&x.id&&x.data)o[x.id]=x.data}catch{}}return o};
const db={};for(const k of['days','items','marks','look','cards','notes','mine','road','lib','hw','co','chat','bugs'])db[k]=col(k);
const plan=col('plan').main||{};if(!Object.keys(plan).length)console.log('УВАГА: плану немає, перевір аргумент plan=');
const RD=Date,fix=at?new RD(at+'T11:00:00').getTime():0;class FD extends RD{constructor(...a){a.length?super(...a):fix?super(fix):super()}static now(){return fix||RD.now()}}
const ctx=vm.createContext({Date:FD,PLAN:plan,localStorage:{getItem(){return null},setItem(){},removeItem(){}},navigator:{},location:{protocol:'http:',hostname:'x'},console,structuredClone,setTimeout,window:{}});
const html=fs.readFileSync(D+'index.html','utf8'),src=[...html.matchAll(/<script src="([\w-]+\.js)"/g)].map(m=>m[1]),use=[...src.slice(0,src.indexOf('store.js')).filter(f=>f!=='scene.js'),'logic.js'];
vm.runInContext(use.map(f=>fs.readFileSync(D+f,'utf8')).join('\n;\n')+'\n;this.X={L:Logic,LS:Lessons,Road,Course};',ctx);
const{L,LS,Road,Course}=ctx.X,S=db,T=L.today(),P=Object.entries(S.lib).map(([id,x])=>({...x,id})).filter(p=>Array.isArray(p.ls)).sort((a,b)=>a.id<b.id?-1:1);LS.extend(P);
const m=L.passed(S),ago=n=>L.add(T,-n),done=[...m],last=P.at(-1),since=last?last.at:'2000-01-01';
const rec=done.filter(([,d])=>d>ago(14)),act=Object.keys(S.days).filter(d=>d>ago(14)&&(S.days[d].les||[]).length).length;
console.log(`Сьогодні ${T}. Пройдено уроків: ${m.size}, за останні 14 днів: ${rec.length}, днів з уроками: ${act} із 14.`);
console.log(last?`Останній набір: ${last.id} «${last.t}», уроків ${last.ls.length}, з них пройдено ${last.ls.filter(l=>m.has(l.id)).length}.`:'Наборів ще не було.');
if(last)console.log('  '+last.ls.map(l=>`${l.id} «${l.t}»${m.has(l.id)?' ✓':''}`).join('; '));const nw=P.flatMap(p=>p.ls).filter(l=>l.tr==='news'&&!m.has(l.id));if(nw.length)console.log(`Непрочитаних випусків новин: ${nw.length}${nw.length>1?'. Нового випуску поки не пиши':''}.`);
console.log('\nЗАПАС (мета: щонайменше 5 тижнів наперед)');
const first=done.map(([,d])=>d).sort()[0]||T,wks=Math.max(1,Math.min(2,Math.ceil((L.add?((new RD(T)-new RD(first))/864e5+1):7)/7)));
for(const t of L.tasks(S).filter(t=>t.tracks)){const q=L.queue(t,m,S),n=rec.filter(([id])=>t.tracks.includes(LS.by[id]?.tr)).length/wks,pl=(t.days||[]).length,w=q.length/Math.max(n,pl*.5,1);
 console.log(`- ${t.id} «${t.title}»: лишилось ${q.length} (${t.tracks.map(k=>k+' '+(LS.TR[k]?.l||[]).filter(l=>!m.has(l.id)).length).join(', ')}). За планом ${pl} на тиждень, насправді ${n.toFixed(1)}. Вистачить приблизно на ${Math.floor(w)} тиж.${w<5?'  ← ДОПИСАТИ':''}`)}
console.log('\nТЕМИ ДОРОГИ БЕЗ УРОКІВ, по порядку');let c=0;
for(const r of Road.L){if(c>=14)break;r.tp.forEach((t,i)=>{if(c>=14||S.road?.[r.id]?.tp?.[i])return;const n=Course.topic(r,i).length;if(n&&Course.full(r,i))return;c++;console.log(`- m:"${r.id}", tp:${i}  ${r.t} (${r.y}, ${r.w}): ${t}${n?`  [вступ є: ${Course.topic(r,i).join(', ')}]`:''}`)})}
console.log('\nПОМИЛКИ (вправи не з першого разу)');const er=[];
for(const id in S.notes){const e=S.notes[id].er,l=LS.by[id];if(!e||!l)continue;for(const i in e)if(e[i]&&l.x?.[i])er.push([m.get(id)||'',id,+i,e[i],l])}
er.sort((a,b)=>a[0]<b[0]?1:-1).slice(0,40).forEach(([d,id,i,n,l])=>{const x=l.x[i],b=S.cards['x:'+id+':'+i]?.b??0;console.log(`- ${d} ${id} «${l.t}» вправа ${i+1}, помилок ${n}, повторень ${b}/3: ${x.d.replace(/\s+/g,' ').slice(0,150)} | треба: ${String(x.s&&x.k==='type'?x.s:x.k==='pick'?x.o[x.a]:x.r||'').replace(/\s+/g,' ').slice(0,90)}`)});
const ce=(S.chat.errors?.e||[]).filter(x=>x.d>=since).slice(-40);if(ce.length){console.log('\nЩО САМЕ ВІН ПИСАВ');ce.forEach(x=>console.log(`- ${x.d} «${x.t}», ${x.i}: ${String(x.v).replace(/\s+/g,' ').slice(0,140)}`))}
console.log('\nСВОЇМИ СЛОВАМИ (шукай хибні пояснення)');
for(const[id,d]of done.filter(([,d])=>d>=since)){const t=S.notes[id]?.t;if(t)console.log(`- ${d} ${id} «${LS.by[id]?.t||id}»: ${String(t).replace(/\s+/g,' ').slice(0,500)}`)}
const hard=Object.keys(S.notes).filter(i=>S.notes[i].fb===3),easy=Object.keys(S.notes).filter(i=>S.notes[i].fb===1);console.log(`\nВІДГУК. Важко: ${hard.map(i=>i+' «'+(LS.by[i]?.t||'')+'»').join('; ')||'немає'}. Легко: ${easy.length}.`);
console.log('\nПОБАЖАННЯ');const w=Object.entries(S.mine).filter(([,x])=>x.k==='wish'&&!x.ls&&!x.ans);console.log(w.length?w.map(([id,x])=>`- mine/${id} (${x.at||''}): ${x.t}`).join('\n'):'- нових немає');
const own=Object.entries(S.mine).filter(([,x])=>x.k==='les').map(([,x])=>x.les?.t).filter(Boolean);if(own.length)console.log('Уроки, які він замовив сам: '+own.join('; '));
const next={};for(const id in LS.by){const z=id.match(/^(.*?)(\d+)$/);if(z)next[z[1]]=Math.max(next[z[1]]||0,+z[2])}
console.log('\nОСТАННІ НОМЕРИ id: '+Object.entries(next).map(([k,n])=>k+String(n).padStart(2,'0')).join(', '));
if(Object.keys(S.bugs).length)console.log('\nПОМИЛКИ ПРОГРАМИ на його телефоні: '+Object.values(S.bugs).slice(-5).map(b=>JSON.stringify(b).slice(0,300)).join('\n'));
