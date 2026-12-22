// Логіка програми: завдання, цілі, борги, серії. Дати завжди місцеві, у вигляді YYYY-MM-DD.
const Logic=(()=>{
const ALL=[1,2,3,4,5,6,7],WK=[1,2,3,4,5],WD=['Пн','Вт','Ср','Чт','Пт','Сб','Нд'];
const f=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dt=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const today=()=>f(new Date()),add=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return f(d)},dow=s=>(dt(s).getDay()+6)%7+1,monday=s=>add(s,1-dow(s));
// План лежить у пам'яті телефону, не в цьому файлі.
const PL=(()=>{try{return JSON.parse(localStorage.getItem('shlyah-plan'))||{}}catch{return{}}})();
const START=PL.start||'2026-12-22',T=PL.tasks||[],H=PL.habits||[],DG=PL.goals||[];
const YEARS=['2027','2028','2029','2030','2031'];
const YT=PL.yt||{};
const GR=[['2027a','2027, січень – березень','Січень – березень'],['2027b','2027, квітень – червень','Квітень – червень'],['2027c','2027, липень – вересень','Липень – вересень'],['2027d','2027, жовтень – грудень','Жовтень – грудень'],['2028','2028',''],['2029','2029',''],['2030','2030',''],['2031','2031','']];
const merge=(S,def,k)=>{const m={};def.forEach(x=>m[x.id]=x);for(const id in S.items)if(S.items[id].kind===k)m[id]={...m[id],...S.items[id],id};return Object.values(m).filter(x=>!x.del).sort((a,b)=>(a.ord??0)-(b.ord??0))};
const tasks=S=>merge(S,T,'task'),goals=S=>merge(S,DG,'goal'),habits=S=>merge(S,H,'habit');
const rest=d=>['12-24','12-25','12-26','01-01'].includes(d.slice(5));
const on=(t,d)=>d>=START&&!rest(d)&&t.days.includes(dow(d))&&(!t.from||d>=t.from)&&(!t.to||d<=t.to);
const HARD={id:'hard',title:'Мінімум: будь-що одне з плану',mins:15,m:15,note:'15 хвилин і спати'};
const missed=(S,t,d)=>{for(let i=1;i<=8;i++){const p=add(d,-i);if(p<START)return false;if(!on(t,p))continue;const x=S.days[p];return!(x?.mode==='hard'?x.done?.hard!=null:x?.done?.[t.id]!=null)}return false};
function plan(S,d){const x=S.days[d]||{},done=x.done||{},base=tasks(S).filter(t=>on(t,d));if(x.mode==='hard'&&base.length)return{list:[HARD],done,hard:true};
 let n=0;return{list:base.map(t=>{const debt=n<2&&missed(S,t,d);if(debt)n++;return{...t,debt,m:t.mins+(debt?Math.min(30,t.mins):0)}}),done,hard:false}}
function state(S,d){if(d<START)return'none';const p=plan(S,d);if(!p.list.length)return'rest';const n=p.list.filter(t=>p.done[t.id]!=null).length;if(n===p.list.length)return'full';if(n)return'part';return d>=today()?'todo':'miss'}
const hardLeft=(S,d)=>{let n=2;const m=monday(d);for(let i=0;i<7;i++)if(S.days[add(m,i)]?.mode==='hard')n--;return Math.max(0,n)};
function stats(S){let run=0,best=0,min=0;const t=today();for(let d=START;d<=t;d=add(d,1)){const k=state(S,d);if(k==='full')best=Math.max(best,++run);else if(k!=='rest'&&d!==t)run=0}
 for(const d in S.days)for(const v of Object.values(S.days[d].done||{}))min+=+v||0;
 let wd=0,wp=0;const m=monday(t);for(let i=0;i<7;i++){const d=add(m,i);wp+=d>=START?(S.days[d]?.mode==='hard'?15:tasks(S).filter(x=>on(x,d)).reduce((a,x)=>a+x.mins,0)):0;for(const v of Object.values(S.days[d]?.done||{}))wd+=+v||0}
 return{streak:run,best,hours:Math.round(min/6)/10,wd,wp}}
// вода: порція щогодини від wf до wt; мета = порція × кількість годин, але не більше 3,5 л
const WATER={ml:150,from:7,to:19};
const wset=S=>({...WATER,...(S.look?.water||{})});
const wgoal=S=>{const w=wset(S);return Math.min(3500,w.ml*Math.max(1,w.to-w.from+1))};
const wnext=(S,h)=>{const w=wset(S);return h<w.from?w.from:h<w.to?h+1:null};
const habDone=(S,d,id)=>{const x=S.days[d];return !!x?.hab?.[id]||(id==='h-water'&&(x?.water||0)>=wgoal(S))};
const pl=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c;
const nice=s=>dt(s).toLocaleDateString('uk',{day:'numeric',month:'long'}),long=s=>{const x=dt(s).toLocaleDateString('uk',{weekday:'long',day:'numeric',month:'long'});return x[0].toUpperCase()+x.slice(1)};
const dn=a=>a.length===7?'щодня':a.join()==='1,2,3,4,5'?'пн–пт':a.join()==='1,2,3,4,5,6'?'пн–сб':a.join()==='1,2,3,4'?'пн–чт':a.map(i=>WD[i-1].toLowerCase()).join(', ');
return{today,add,monday,dow,tasks,goals,habits,plan,state,stats,hardLeft,wset,wgoal,wnext,habDone,pl,nice,long,dn,WD,YEARS,YT,GR,START}})();
if(typeof module!=='undefined')module.exports=Logic;
