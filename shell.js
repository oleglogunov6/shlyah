// Каркас екрана. Сама сторінка не прокручується, рухається лише #app. Тому меню й кнопки внизу не можуть з’їхати,
// навіть коли iPhone після клавіатури лишає екран трохи зсунутим.
const Shell=(()=>{
const app=document.getElementById('app'),root=document.documentElement,touch=matchMedia('(pointer:coarse)').matches,cut={t:0,b:0},subs=[];
const typing=()=>!!document.activeElement?.matches('textarea,select,input:not([type=range]):not([type=color])');
// клавіатура сховалась: повертаємо екран на місце, і свій, і той, у якому відкрито програму
function settle(){if(typing())return;if(scrollY||scrollX)scrollTo(0,0);if(document.body.scrollTop)document.body.scrollTop=0;if(root.scrollTop)root.scrollTop=0;if(touch&&parent!==self)root.scrollIntoView({block:'end'});look()}
// яку частину програми справді видно: якщо низ або верх сховано за край екрана, програма стискається до видимого
let tm=0,left=0;const io=touch&&new IntersectionObserver(l=>{const e=l.at(-1),a=e.boundingClientRect,b=e.intersectionRect;if(typing()||!a.height||b.height<a.height*.3)return;
 const t=Math.round(b.top-a.top),d=Math.round(a.bottom-b.bottom),T=t<3?0:t,B=d<3?0:d;if(T!==cut.t||B!==cut.b){cut.t=T;cut.b=B;root.style.setProperty('--ct',T+'px');root.style.setProperty('--cb',B+'px');left=4;subs.forEach(f=>f(cut))}
 if(left-->0){clearTimeout(tm);tm=setTimeout(look,260)}},{threshold:Array.from({length:21},(_,i)=>i/20)});
function look(){if(io){io.unobserve(document.body);io.observe(document.body)}}
look();document.addEventListener('focusout',()=>{for(const t of[80,400,900])setTimeout(settle,t)});addEventListener('resize',()=>{left=3;look()});addEventListener('pageshow',settle);document.addEventListener('visibilitychange',()=>{if(!document.hidden)settle()});
return{y:()=>app.scrollTop,to:y=>{app.scrollTop=y},cut,touch,typing,settle,on:f=>subs.push(f)}})();
