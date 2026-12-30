// Вигляд програми. Кожна група має параметри: [назва, мінімум, максимум, стандарт, одиниця]. Збережене лежить у базі, look/main.
const Look=(()=>{
const G={
btn:{n:'Кнопки',p:{w:['Ширина',30,100,46,'%'],h:['Висота',44,88,54,'px'],r:['Заокруглення',0,44,16,'px'],t:['Розмір тексту',14,24,16,'px']}},
task:{n:'Завдання',p:{w:['Ширина',70,100,100,'%'],h:['Висота',52,130,74,'px'],r:['Заокруглення',0,44,18,'px'],t:['Розмір тексту',14,24,17,'px'],g:['Відстань між рядками',2,28,10,'px'],k:['Розмір галочки',24,56,34,'px']}},
water:{n:'Вода',p:{w:['Ширина',70,100,100,'%'],h:['Висота',190,420,240,'px'],r:['Заокруглення',0,48,24,'px'],t:['Розмір цифри',28,80,48,'px'],b:['Висота кнопок',48,96,62,'px']}},
hab:{n:'Їжа й сон',p:{w:['Ширина',70,100,100,'%'],h:['Висота',48,120,66,'px'],r:['Заокруглення',0,44,18,'px'],t:['Розмір тексту',14,24,16,'px'],g:['Відстань між рядками',2,28,8,'px'],k:['Розмір галочки',24,56,30,'px']}},
nav:{n:'Меню',p:{b:['Нижче або вище',-80,90,0,'px'],w:['Ширина',80,100,100,'%'],h:['Висота',56,96,68,'px'],r:['Заокруглення',0,48,24,'px'],k:['Розмір іконок',18,36,24,'px'],t:['Розмір тексту',12,16,13,'px']}},
head:{n:'Картинка',p:{h:['Висота',200,440,320,'px'],t:['Розмір назви',22,48,32,'px']}},
note:{n:'Картки',p:{r:['Заокруглення',0,40,18,'px'],p:['Відступ усередині',10,32,16,'px']}},
text:{n:'Текст',p:{t:['Звичайний текст',14,21,16,'px'],z:['Заголовки',18,36,24,'px']}}};
const COL=[['#0a57c2','Синій'],['#0b7a75','Бірюзовий'],['#a3361b','Цегляний'],['#a81e5b','Малиновий'],['#5b3fb5','Фіолетовий'],['#2b3640','Графітовий']];
const OR=['co','tasks','bonus','fact','water','habits','goal'];
function norm(x){x=x||{};const v={};for(const g in G){v[g]={};for(const k in G[g].p){const p=G[g].p[k],n=Number(x.v?.[g]?.[k]);v[g][k]=Number.isFinite(n)&&x.v?.[g]?.[k]!=null?Math.min(p[2],Math.max(p[1],n)):p[3]}}
 const o=(Array.isArray(x.order)?x.order:[]).filter((b,i,a)=>OR.includes(b)&&a.indexOf(b)===i);
 // порядок, збережений до появи нового блока: він стає після свого сусіда, а перший блок угорі
 for(const b of OR)if(!o.includes(b)){const p=OR[OR.indexOf(b)-1];if(!p)o.unshift(b);else if(o.includes(p))o.splice(o.indexOf(p)+1,0,b);else o.push(b)}
 return{v,color:/^#[0-9a-f]{6}$/i.test(x.color)?x.color:COL[0][0],theme:['light','dark'].includes(x.theme)?x.theme:'',order:o,hide:(Array.isArray(x.hide)?x.hide:[]).filter(b=>OR.includes(b))}}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=a=>'#'+a.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
const lum=a=>{const[r,g,b]=a.map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
const con=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
// підганяє колір, щоб текст ним читався на тлі
const fit=(c,bg,to)=>{let a=rgb(c);for(let i=0;i<40&&con(a,bg)<5.6;i++)a=a.map((n,j)=>n+(to[j]-n)*.08);return a};
function apply(L){const s=document.documentElement.style;for(const g in L.v)for(const k in L.v[g])s.setProperty(`--${g}-${k}`,L.v[g][k]+G[g].p[k][4]);
 const a=fit(L.color,[255,255,255],[0,0,0]),d=fit(L.color,[15,30,43],[255,255,255]);s.setProperty('--acL',hex(a));s.setProperty('--acD',hex(d));s.setProperty('--onL','#fff');s.setProperty('--onD','#0b1824');s.colorScheme=L.theme||''}
return{G,COL,norm,apply}})();
if(typeof module!=='undefined')module.exports=Look;
