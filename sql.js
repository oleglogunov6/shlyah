// Маленький SQL для вправ: працює в телефоні без інтернету. Уміє SELECT з JOIN, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT, а також INSERT, UPDATE, DELETE.
// Поведінка звірена з SQLite. Бази для вправ лежать тут же, кожна вправа отримує свіжу копію.
const Sql=(()=>{
const DB={sklad:{
 robots:[['id','name','model','battery','zone_id'],[1,'Бджола','AMR-1',82,1],[2,'Джміль','AMR-1',35,1],[3,'Віл','AMR-3',64,2],[4,'Кріт','AMR-3',12,3],[5,'Лис','AMR-2',97,null],[6,'Рак','AMR-2',50,2]],
 zones:[['id','name','shelves'],[1,'Приймання',12],[2,'Полиці',40],[3,'Видача',8],[4,'Заряджання',0]],
 tasks:[['id','robot_id','item','weight','status'],[1,1,'коробка',5,'done'],[2,1,'палета',120,'done'],[3,2,'коробка',7,'failed'],[4,3,'двигун',90,'done'],[5,3,'коробка',4,'new'],[6,4,'палета',150,'failed'],[7,6,'крило',18,'done'],[8,6,'коробка',6,'done'],[9,null,'двигун',95,'new']]}};
const tables=n=>{const o={};for(const t in DB[n||'sklad']){const[c,...r]=DB[n||'sklad'][t];o[t]={c:[...c],r:r.map(x=>[...x])}}return o};
const bad=m=>{const e=new Error(m);e.name='SQL';throw e};
const KW=new Set('SELECT DISTINCT FROM WHERE AND OR NOT IN IS NULL LIKE BETWEEN JOIN INNER LEFT OUTER ON GROUP BY HAVING ORDER ASC DESC LIMIT OFFSET AS INSERT INTO VALUES UPDATE SET DELETE CASE WHEN THEN ELSE END'.split(' '));
function lex(s){const o=[];let i=0;while(i<s.length){const c=s[i];if(/\s/.test(c)){i++;continue}if(c==='-'&&s[i+1]==='-'){while(i<s.length&&s[i]!=='\n')i++;continue}
 if(c==="'"){let v='',j=i+1;for(;;){if(j>=s.length)bad('Не закрито лапку '+"'");if(s[j]==="'"){if(s[j+1]==="'"){v+="'";j+=2;continue}break}v+=s[j++]}o.push({t:'s',v});i=j+1;continue}
 if(c==='"')bad("Текст у SQL пишуть в одинарних лапках: 'done'");
 let m;if((m=/^\d+(\.\d+)?/.exec(s.slice(i)))){o.push({t:'n',v:+m[0],f:m[0].includes('.')});i+=m[0].length;continue}
 if((m=/^[\p{L}_][\p{L}\p{N}_]*/u.exec(s.slice(i)))){const u=m[0].toUpperCase();o.push(KW.has(u)?{t:'k',v:u}:{t:'i',v:m[0]});i+=m[0].length;continue}
 if((m=/^(<>|!=|<=|>=|\|\||[-+*\/%=<>(),.;])/.exec(s.slice(i)))){o.push({t:'o',v:m[0]});i+=m[0].length;continue}
 bad('Незрозумілий символ: '+c)}return o}
const FN={COUNT:1,SUM:1,AVG:1,MIN:1,MAX:1},SF={ROUND:(x,n=0)=>x==null?null:Math.round((+x+Number.EPSILON)*10**n)/10**n,UPPER:x=>x==null?null:String(x).toUpperCase(),LOWER:x=>x==null?null:String(x).toLowerCase(),LENGTH:x=>x==null?null:[...String(x)].length,ABS:x=>x==null?null:Math.abs(x),COALESCE:(...a)=>a.find(x=>x!=null)??null};
function parse(src){const T=lex(src);let p=0;const pk=()=>T[p],is=v=>T[p]&&T[p].t!=='s'&&T[p].v===v,eat=v=>is(v)&&(p++,true),sh=()=>T[p]?`«${T[p].v}»`:'кінець запиту',need=v=>eat(v)||bad(`Тут чекаю ${v}, а бачу ${sh()}`),name=w=>{if(T[p]?.t!=='i')bad(`Тут має бути ${w}, а бачу ${sh()}`);return T[p++].v};
 const or=()=>{let a=and();while(eat('OR'))a={k:'or',a,b:and()};return a},and=()=>{let a=not();while(eat('AND'))a={k:'and',a,b:not()};return a},not=()=>eat('NOT')?{k:'not',a:not()}:cmp();
 function cmp(){let a=add();for(;;){if(eat('IS')){const n=eat('NOT');need('NULL');a={k:'null',a,n};continue}const n=T[p]?.v==='NOT'&&T[p].t==='k'&&/^(IN|LIKE|BETWEEN)$/.test(T[p+1]?.v)&&(p++,true);
   if(eat('IN')){need('(');const l=[];do l.push(add());while(eat(','));need(')');a={k:'in',a,l,n};continue}if(eat('LIKE')){a={k:'like',a,b:add(),n};continue}if(eat('BETWEEN')){const x=add();need('AND');a={k:'btw',a,x,y:add(),n};continue}
   const o=T[p];if(o?.t==='o'&&/^(=|<>|!=|<|>|<=|>=)$/.test(o.v)){p++;a={k:'cmp',o:o.v,a,b:add()};continue}return a}}
 const add=()=>{let a=mul();while(T[p]?.t==='o'&&/^(\+|-|\|\|)$/.test(T[p].v)){const o=T[p++].v;a={k:'op',o,a,b:mul()}}return a},mul=()=>{let a=at();while(T[p]?.t==='o'&&/^[*\/%]$/.test(T[p].v)){const o=T[p++].v;a={k:'op',o,a,b:at()}}return a};
 function at(){const x=T[p];if(!x)bad('Запит обірвався: не вистачає значення');if(x.t==='n'||x.t==='s'){p++;return{k:'v',v:x.v,f:x.f}}if(eat('NULL'))return{k:'v',v:null};if(eat('-'))return{k:'op',o:'-',a:{k:'v',v:0},b:at()};if(eat('(')){const e=or();need(')');return e}
  if(eat('CASE')){const w=[];while(eat('WHEN')){const a=or();need('THEN');w.push([a,or()])}const e=eat('ELSE')?or():{k:'v',v:null};need('END');return{k:'case',w,e}}
  if(x.t==='i'){p++;if(eat('(')){const f=x.v.toUpperCase();if(!FN[f]&&!SF[f])bad(`Немає функції ${x.v}`);if(FN[f]){if(f==='COUNT'&&eat('*')){need(')');return{k:'agg',f,a:null}}const d=eat('DISTINCT'),a=or();need(')');return{k:'agg',f,a,d}}const a=[];if(!is(')'))do a.push(or());while(eat(','));need(')');return{k:'fn',f,a}}
   if(eat('.')){if(eat('*'))return{k:'all',t:x.v};return{k:'col',t:x.v,c:name('назва колонки')}}return{k:'col',c:x.v}}
  bad(is('SELECT')?'Запит усередині запиту цей тренажер не вміє. Спробуй JOIN':`Тут має бути значення або колонка, а бачу ${sh()}`)}
 const tb=()=>{const t=name('назва таблиці');eat('AS');return{t,a:T[p]?.t==='i'?T[p++].v:t}};
 let q;if(eat('SELECT')){q={k:'sel',d:eat('DISTINCT'),f:[],j:[]};do{if(eat('*')){q.f.push({e:{k:'all'}});continue}const s=p,e=or();let a=null;if(eat('AS'))a=name('назва після AS');else if(T[p]?.t==='i')a=T[p++].v;q.f.push({e,a,src:T.slice(s,p-(a?1:0)).filter(x=>x.v!=='AS').map(x=>x.t==='s'?`'${x.v}'`:x.v).join('')})}while(eat(','));
  if(eat('FROM')){q.from=tb();for(;;){let l=0;if(eat('LEFT')){eat('OUTER');l=1;need('JOIN')}else if(eat('INNER'))need('JOIN');else if(!eat('JOIN'))break;const t=tb();need('ON');q.j.push({...t,l,on:or()})}}
  if(eat('WHERE'))q.w=or();if(eat('GROUP')){need('BY');q.g=[];do q.g.push(or());while(eat(','))}if(eat('HAVING'))q.h=or();if(eat('ORDER')){need('BY');q.o=[];do{const e=or();q.o.push({e,d:eat('DESC')?-1:(eat('ASC'),1)})}while(eat(','))}if(eat('LIMIT')){q.l=at().v;if(eat('OFFSET'))q.of=at().v}}
 else if(eat('INSERT')){need('INTO');q={k:'ins',t:name('назва таблиці'),v:[]};if(eat('(')){q.c=[];do q.c.push(name('назва колонки'));while(eat(','));need(')')}need('VALUES');do{need('(');const r=[];do r.push(or());while(eat(','));need(')');q.v.push(r)}while(eat(','))}
 else if(eat('UPDATE')){q={k:'upd',t:name('назва таблиці'),s:[]};need('SET');do{const c=name('назва колонки');need('=');q.s.push([c,or()])}while(eat(','));if(eat('WHERE'))q.w=or()}
 else if(eat('DELETE')){need('FROM');q={k:'del',t:name('назва таблиці')};if(eat('WHERE'))q.w=or()}
 else bad(`Запит починають зі слова SELECT, INSERT, UPDATE або DELETE, а тут ${sh()}`);
 eat(';');if(p<T.length)bad(`Зайве або не на своєму місці: ${sh()}`);return q}
const rank=v=>v==null?0:typeof v==='number'?1:2,ord=(a,b)=>rank(a)-rank(b)||(a==null?0:a<b?-1:a>b?1:0),yes=v=>v!=null&&v!==0&&v!==false;
const has=e=>!!e&&(e.k==='agg'||['a','b','x','y','e'].some(k=>e[k]&&typeof e[k]==='object'&&(Array.isArray(e[k])?e[k].some(has):has(e[k])))||(e.l||[]).some?.(has)||(e.w||[]).some?.(z=>Array.isArray(z)&&z.some(has)));
function ev(e,R,G){const g=x=>ev(x,R,G),n=x=>x===true?1:x===false?0:x;switch(e.k){
 case'v':return e.v;case'col':{const c=e.c.toLowerCase(),t=e.t?.toLowerCase(),m=R.h.map((h,i)=>[h,i]).filter(([h])=>h.c.toLowerCase()===c&&(!t||h.t.toLowerCase()===t));if(!m.length){if(!t&&R.al&&c in R.al)return R.al[c];if(!R.h.length)bad('Не вистачає FROM: звідки брати дані?');bad(`Немає колонки ${e.t?e.t+'.':''}${e.c}. Є: ${[...new Set(R.h.map(h=>h.c))].join(', ')}`)}if(m.length>1)bad(`Колонка ${e.c} є в кількох таблицях. Уточни: ${m.map(([h])=>h.t+'.'+h.c).join(' чи ')}`);return R.r?R.r[m[0][1]]:null}
 case'all':bad('Зірочка * тут не підходить');case'or':{const a=g(e.a);if(a!=null&&yes(a))return 1;const b=g(e.b);if(b!=null&&yes(b))return 1;return a==null||b==null?null:0}case'and':{const a=g(e.a);if(a!=null&&!yes(a))return 0;const b=g(e.b);if(b!=null&&!yes(b))return 0;return a==null||b==null?null:1}case'not':{const a=g(e.a);return a==null?null:yes(a)?0:1}
 case'null':return n((g(e.a)==null)!==!!e.n);case'in':{const a=g(e.a);if(a==null)return null;const l=e.l.map(g);if(l.some(x=>x===a))return e.n?0:1;return l.some(x=>x==null)?null:e.n?1:0}
 case'like':{const a=g(e.a),b=g(e.b);if(a==null||b==null)return null;const r=new RegExp('^'+String(b).replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/%/g,'[\\s\\S]*').replace(/_/g,'[\\s\\S]')+'$','iu');return n(r.test(String(a))!==!!e.n)}
 case'btw':{const a=g(e.a),x=g(e.x),y=g(e.y);if(a==null||x==null||y==null)return null;return n((ord(a,x)>=0&&ord(a,y)<=0)!==!!e.n)}
 case'cmp':{const a=g(e.a),b=g(e.b);if(a==null||b==null)return null;const c=ord(a,b);return n({'=':c===0,'<>':c!==0,'!=':c!==0,'<':c<0,'>':c>0,'<=':c<=0,'>=':c>=0}[e.o])}
 case'op':{const a=g(e.a),b=g(e.b);if(a==null||b==null)return null;if(e.o==='||')return String(a)+b;const x=+a||0,y=+b||0;if(e.o==='/'||e.o==='%'){if(!y)return null;return e.o==='%'?x%y:Number.isInteger(x)&&Number.isInteger(y)&&!e.a.f&&!e.b.f?Math.trunc(x/y):x/y}return e.o==='+'?x+y:e.o==='-'?x-y:x*y}
 case'case':for(const[a,b]of e.w)if(yes(g(a)))return g(b);return g(e.e);case'fn':return SF[e.f](...e.a.map(g));
 case'agg':{if(!G)bad(`${e.f} не можна писати у WHERE. Для груп є HAVING`);if(!e.a)return G.length;let v=G.map(r=>ev(e.a,{...R,r},null)).filter(x=>x!=null);if(e.d)v=[...new Set(v)];if(e.f==='COUNT')return v.length;if(!v.length)return null;if(e.f==='MIN')return v.reduce((a,b)=>ord(a,b)<=0?a:b);if(e.f==='MAX')return v.reduce((a,b)=>ord(a,b)>=0?a:b);const s=v.reduce((a,b)=>a+(+b||0),0);return e.f==='SUM'?s:s/v.length}}}
const find=(D,t)=>{const k=Object.keys(D).find(x=>x.toLowerCase()===t.toLowerCase());return k?D[k]:bad(`Немає таблиці ${t}. Є: ${Object.keys(D).join(', ')}`)};
function select(q,D){let h=[],rows=[[]];if(q.from){const t=find(D,q.from.t);h=t.c.map(c=>({t:q.from.a,c}));rows=t.r}
 for(const j of q.j){const t=find(D,j.t),h2=[...h,...t.c.map(c=>({t:j.a,c}))],o=[];ev(j.on,{h:h2,r:null},null);for(const r of rows){let hit=0;for(const s of t.r){const x=[...r,...s];if(yes(ev(j.on,{h:h2,r:x},null))){o.push(x);hit=1}}if(!hit&&j.l)o.push([...r,...t.c.map(()=>null)])}h=h2;rows=o}
 if(q.w){if(has(q.w))bad('COUNT, SUM та інші не можна писати у WHERE. Для груп є HAVING');if(q.from)ev(q.w,{h,r:null},null);rows=rows.filter(r=>yes(ev(q.w,{h,r},null)))}
 const F=q.f.flatMap(f=>f.e.k!=='all'?[f]:(()=>{const l=h.filter(x=>!f.e.t||x.t.toLowerCase()===f.e.t.toLowerCase());if(!l.length)bad(f.e.t?`Немає таблиці ${f.e.t} у FROM`:'Не вистачає FROM: звідки брати дані?');return l.map(x=>({e:{k:'col',t:x.t,c:x.c},src:x.c}))})()),ag=q.g||F.some(f=>has(f.e))||has(q.h);
 let set;if(ag){if(q.g){const m=new Map();for(const r of rows){const k=JSON.stringify(q.g.map(g=>{const al=g.k==='col'&&!g.t&&F.find(f=>f.a?.toLowerCase()===g.c.toLowerCase());return ev(al?al.e:g,{h,r},null)}));m.has(k)?m.get(k).push(r):m.set(k,[r])}set=[...m.values()].map(G=>({r:G[0],G}))}else set=[{r:rows[0]||h.map(()=>null),G:rows}]}else set=rows.map(r=>({r,G:null}));
 const al=(x,v)=>{const o={};F.forEach((f,i)=>{if(f.a)o[f.a.toLowerCase()]=v[i]});return o};let out=set.map(s=>{const v=F.map(f=>ev(f.e,{h,r:s.r},s.G));return{v,s,al:al(s,v)}});if(!set.length&&q.from)F.forEach(f=>ev(f.e,{h,r:null},ag?[]:null));
 if(q.h)out=out.filter(x=>yes(ev(q.h,{h,r:x.s.r,al:x.al},x.s.G)));if(q.d){const m=new Set();out=out.filter(x=>{const k=JSON.stringify(x.v);return!m.has(k)&&m.add(k)})}
 if(q.o)out=out.map(x=>({x,k:q.o.map(o=>{const e=o.e;if(e.k==='v'&&Number.isInteger(e.v)&&e.v>0&&e.v<=F.length)return x.v[e.v-1];if(e.k==='col'&&!e.t&&e.c.toLowerCase()in x.al)return x.al[e.c.toLowerCase()];return ev(e,{h,r:x.s.r,al:x.al},x.s.G)})})).sort((a,b)=>{for(let i=0;i<q.o.length;i++){const c=ord(a.k[i],b.k[i])*q.o[i].d;if(c)return c}return 0}).map(z=>z.x);
 let r=out.map(x=>x.v);if(q.l!=null)r=r.slice(q.of||0,(q.of||0)+q.l);return{c:F.map(f=>f.a||(f.e.k==='col'?f.e.c:f.src)),r}}
function exec(src,D){if(!src.trim())bad('Тут порожньо. Почни з SELECT');const q=parse(src);if(q.k==='sel')return select(q,D);const t=find(D,q.t),ix=c=>{const i=t.c.findIndex(x=>x.toLowerCase()===c.toLowerCase());return i<0?bad(`Немає колонки ${c}. Є: ${t.c.join(', ')}`):i},h=t.c.map(c=>({t:q.t,c}));
 if(q.k==='ins'){const c=(q.c||t.c).map(ix);for(const v of q.v){if(v.length!==c.length)bad(`Колонок ${c.length}, а значень ${v.length}`);const r=t.c.map(()=>null);c.forEach((i,j)=>r[i]=ev(v[j],{h:[],r:[]},null));if(r[0]==null&&t.c[0]==='id')r[0]=Math.max(0,...t.r.map(x=>x[0]))+1;if(t.c[0]==='id'&&t.r.some(x=>x[0]===r[0]))bad(`id ${r[0]} уже зайнятий`);t.r.push(r)}return{n:q.v.length}}
 if(q.w)ev(q.w,{h,r:null},null);const hit=r=>!q.w||yes(ev(q.w,{h,r},null));
 if(q.k==='upd'){const s=q.s.map(([c,e])=>[ix(c),e]);let n=0;t.r=t.r.map(r=>{if(!hit(r))return r;n++;const x=[...r];s.forEach(([i,e])=>x[i]=ev(e,{h,r},null));return x});return{n}}
 const k=t.r.length;t.r=t.r.filter(r=>!hit(r));return{n:k-t.r.length}}
// вправа: виконуємо запит учня й еталон на однакових копіях бази, порівнюємо таблиці
const sort=r=>r.map(x=>JSON.stringify(x.map(v=>typeof v==='number'?Math.round(v*1e6)/1e6:v))).sort();
function check(x,code){const A=tables(x.db),B=tables(x.db);let u;try{u=exec(code,A)}catch(e){return{err:e.message}}let w=exec(x.r,B);if(x.q){w=exec(x.q,B);const n=u.n;u=exec(x.q,A);u.n=n}
 if(!u.c)return{err:'Цей запит змінює дані. Тут треба їх прочитати: SELECT'};const o=/\border\s+by\b/i.test(x.q||x.r),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),a=sort(u.r),b=sort(w.r);let m='';
 if(u.c.length!==w.c.length)m=`Колонок має бути ${w.c.length}, а в тебе ${u.c.length}`;else if(u.r.length!==w.r.length)m=`Рядків має бути ${w.r.length}, а в тебе ${u.r.length}`;else if(!same(a,b)){const z=r=>sort(r.map(x=>x.map(v=>JSON.stringify(v)).sort()));m=same(z(u.r),z(w.r))?'Дані правильні, але колонки в іншому порядку. Звір із завданням':'Рядків стільки, скільки треба, але значення інші'}else if(o&&!same(u.r.map(r=>JSON.stringify(r)),w.r.map(r=>JSON.stringify(r)))&&!tie(u,w,x))m='Дані ті самі, але порядок інший. Глянь на ORDER BY';
 return{ok:!m,m,c:u.c,r:u.r,n:u.n}}
// однакові значення сортування можуть іти в будь-якому порядку
function tie(u,w,x){const q=parse(x.q||x.r),k=(q.o||[]).map(o=>{const c=o.e.c?.toLowerCase();return w.c.findIndex(z=>z.toLowerCase()===c)});if(k.some(i=>i<0))return false;const f=r=>JSON.stringify(k.map(i=>r[i]));return u.r.every((r,i)=>f(r)===f(w.r[i]))}
return{exec,tables,check,DB}})();
if(typeof module!=='undefined')module.exports=Sql;
