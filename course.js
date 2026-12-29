// Курс: які уроки закривають кожну тему дороги. Запис «js 1-7» означає js-01…js-07, «read-1 9» означає read-1-09.
// Уроки з бібліотеки приносять свою тему самі: поля m (модуль) і tp (номер теми від 0).
// Знак ~ означає вступ: уроки є, але тему самі не закривають, глибші прийдуть ближче до модуля (full:1 в уроці з бібліотеки).
const Course=(()=>{
const T={
git:['git 1-2 4-7','git 3','git 8','git 9','git 10','lap 20 30'],
html:['web 1-2, lap 2','web 3-4, lap 11','web 9-10, lap 1','web 11-12, lap 9','web 5 7 14, lap 4 12','web 15-16, lap 5','web 19-21','web 16, lap 13','web 6 8 13 17-18'],
js:['js 1-7','js 8-12 36 39','js 13-19','js 22 24 31','js 27-28 32','js 29 33 41','js 34','js 23 40','js 20-21 25-26 35 37-38','js 30 42, kata 1-20'],
ts:['ts 1 3','ts 2','ts 4','ts 5','ts 6','ts 7-8'],
nodejs:['node 1','node 2-4','node 6','node 5','~node 7','node 8'],
data:[null,null,null,'tech 12, sql 1-5','sql 6-8',null],
deploy:['~tech 13',null,'~node 7',null,null,null],
elec:['~robo 2','~tech 1','~robo 3, math 9','~tech 17','~robo 4, math 10',null,'~tech 16'],
plc1:['~robo 5','~robo 6','~robo 7','~robo 8','~robo 8','~robo 8'],
car:[null,'~math 1','~robo 3','~bot 1-12','~math 10'],
maths:['~math 4-5','~math 2-3','~math 11','~math 8','~math 12','~math 9','~math 6-7'],
safe:['~read-1 15','~robo 9'],
ros1:['~read-1 11'],ind:['~math 2, robo 10','~read-1 5'],
cv:['~tech 19, read-1 8'],nav:['~read-1 9','~read-1 9','~read-1 9','~read-1 10',null,'~read-1 14'],
manip:['~math 6-7, read-1 5',null,null,'~read-1 6'],twins:['~read-1 13'],aibot:['~tech 20',null,'~read-1 13'],
eng:[null,null,null,null,'~en 36 57 60','en 1-36','en 37-60']};
const ids=s=>!s?[]:s.replace('~','').split(',').flatMap(q=>{const[k,...n]=q.trim().split(' ');return n.flatMap(r=>{const[a,b=a]=r.split('-').map(Number);return Array.from({length:b-a+1},(_,i)=>k+'-'+String(a+i).padStart(2,'0'))})});
let rev=-1,X={};
// тема -> уроки, які вже є в програмі
const topic=(m,i)=>{if(rev!==Lessons.rev){rev=Lessons.rev;X={};for(const k in T)T[k].forEach((s,j)=>{const a=ids(s).filter(id=>Lessons.by[id]);if(a.length)X[k+':'+j]=a});
  for(const id in Lessons.by){const l=Lessons.by[id];if(l.m&&l.tp!=null){const a=X[l.m+':'+l.tp]??=[];if(!a.includes(id))a.push(id)}}}return X[m.id+':'+i]||[]};
// чи вистачає цих уроків, щоб тема вважалась пройденою
const full=(m,i)=>{const s=T[m.id]?.[i];return s?s[0]!=='~'||topic(m,i).some(id=>Lessons.by[id].full):topic(m,i).some(id=>Lessons.by[id].full)};
const all=m=>[...new Set(m.tp.flatMap((_,i)=>topic(m,i)))];
return{topic,all,full,T,ids}})();
if(typeof module!=='undefined')module.exports=Course;
