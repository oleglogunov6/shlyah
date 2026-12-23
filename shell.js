// Каркас екрана. Сама сторінка не прокручується, рухається лише #app. Тому меню й кнопки внизу не можуть з’їхати,
// навіть коли iPhone після клавіатури лишає екран трохи зсунутим.
const Shell=(()=>{
const app=document.getElementById('app'),root=document.documentElement,touch=matchMedia('(pointer:coarse)').matches,solo=matchMedia('(display-mode: standalone)').matches||!!navigator.standalone,inner=parent!==self,phone=/iP(hone|od)/.test(navigator.userAgent);
const cut={t:0,b:0,low:0},io_={t:0,b:0},subs=[];
const typing=()=>!!document.activeElement?.matches('textarea,select,input:not([type=range]):not([type=color])');
// Програма в чужій рамці, відкрита з іконки на iPhone: рамка отримує висоту всього екрана, хоча зверху стоїть смуга з годинником.
// Низ через це опиняється за краєм. Рахуємо, скільки саме: висота екрана мінус смуга годинника мінус рядок Claude (48).
const BAR={568:20,667:20,736:20,812:50,844:47,852:59,874:62,896:48,912:68,926:47,932:59,956:62};
function low(){if(!(touch&&inner&&solo&&phone))return 0;const up=innerHeight>=innerWidth,L=Math.max(screen.width,screen.height),H=up?L:Math.min(screen.width,screen.height),s=up?BAR[L]??(L>=812?62:20):0;return Math.max(0,Math.min(120,innerHeight-(H-s-48)))}
// внизу iPhone без кнопки є смужка жестів: тримаємось вище неї
const lip=()=>inner&&solo&&phone&&innerHeight>=innerWidth&&Math.max(screen.width,screen.height)>=812?22:0;
const edge=document.createElement('i');edge.setAttribute('aria-hidden','true');edge.style.cssText='position:absolute;left:0;width:1px;height:1px;pointer-events:none;visibility:hidden';document.body.append(edge);
function apply(){const l=low(),t=io_.t,b=Math.max(io_.b,l)+lip();edge.style.bottom=l+'px';if(t===cut.t&&b===cut.b)return;cut.t=t;cut.b=b;cut.low=l;root.style.setProperty('--ct',t+'px');root.style.setProperty('--cb',b+'px');subs.forEach(f=>f(cut))}
// клавіатура сховалась: повертаємо екран на місце, і свій, і той, у якому відкрито програму
function settle(){if(typing())return;if(scrollY||scrollX)scrollTo(0,0);if(document.body.scrollTop)document.body.scrollTop=0;if(root.scrollTop)root.scrollTop=0;if(touch&&inner)edge.scrollIntoView({block:'end',inline:'nearest'});look()}
// якщо браузер каже, що частину програми не видно, теж стискаємось до видимого
let tm=0,left=0;const io=touch&&new IntersectionObserver(l=>{const e=l.at(-1),a=e.boundingClientRect,b=e.intersectionRect;if(typing()||!a.height||b.height<a.height*.3)return;
 const t=Math.round(b.top-a.top),d=Math.round(a.bottom-b.bottom),T=t<3?0:t,B=d<3?0:d;if(T!==io_.t||B!==io_.b){io_.t=T;io_.b=B;left=4;apply()}
 if(left-->0){clearTimeout(tm);tm=setTimeout(look,260)}},{threshold:Array.from({length:21},(_,i)=>i/20)});
function look(){if(io){io.unobserve(document.body);io.observe(document.body)}}
apply();look();setTimeout(settle,700);
document.addEventListener('focusout',()=>{for(const t of[80,400,900])setTimeout(settle,t)});addEventListener('resize',()=>{apply();left=3;look()});addEventListener('orientationchange',()=>setTimeout(()=>{apply();settle()},400));addEventListener('hashchange',()=>setTimeout(settle,300));addEventListener('pageshow',settle);document.addEventListener('visibilitychange',()=>{if(!document.hidden)settle()});
// широкий екран: ноутбук, планшет або телефон боком
const wide=()=>innerWidth>=900||innerWidth>=560&&innerWidth>=innerHeight*1.2;
return{y:()=>app.scrollTop,to:y=>{app.scrollTop=y},cut,touch,solo,typing,settle,wide,on:f=>subs.push(f)}})();
