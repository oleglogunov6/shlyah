# вставляє дані сцени в scene.js і стилі в more.css
import json,re
V='../../';A=''
D=open(A+'data.json').read();lq=json.load(open(A+'lq.json'));s=open(V+'scene.js').read();s=re.sub(r'/\*DATA\*/.*?/\*END\*/',lambda m:'/*DATA*/'+D+'/*END*/',s,flags=re.S);open(V+'scene.js','w').write(s)
I=lambda v,w='':f"url(road-{v}{'-wide' if w else ''}.webp),url({lq.get(('wide' if w else 'phone')+v,lq['phone'+v])})"
c='''/*scene: 3D-картинка вгорі*/
#road{position:absolute;inset:0;cursor:pointer;-webkit-tap-highlight-color:transparent;overflow:hidden;--hh:calc(var(--head-h) + env(safe-area-inset-top,0px));--rh:max(min(var(--hh),67cqw),52.7cqw);background:light-dark(#fff,#000) linear-gradient(to top,var(--sky1) calc(var(--rh)*.88),var(--sky0))}
header>.in{pointer-events:none}#gear{pointer-events:auto}
.scp,.scl{position:absolute;bottom:0;left:50%;height:var(--rh);transform:translateX(-50%)}.scp{aspect-ratio:1.9;background:center bottom/cover no-repeat;-webkit-mask-image:linear-gradient(#0000,#000 14%);mask-image:linear-gradient(#0000,#000 14%)}.scl{aspect-ratio:393/227}
.scc,.scw,.sck{position:absolute;background-repeat:no-repeat}.scw{opacity:0;-webkit-mask:linear-gradient(90deg,#0000,#000 9% 91%,#0000),linear-gradient(#0000,#000 7% 93%,#0000);-webkit-mask-composite:source-in;mask:linear-gradient(90deg,#0000,#000 9% 91%,#0000),linear-gradient(#0000,#000 7% 93%,#0000);mask-composite:intersect}.scw.hi{animation:scw 1.1s steps(12,jump-none) 3}@keyframes scw{0%{opacity:1;background-position-x:0%}100%{opacity:1;background-position-x:100%}}
.sck{width:4.2%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);background:#17a34a url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 12.5l4 4 8-9'/%3E%3C/svg%3E") center/88%;box-shadow:0 0 0 1.5px #fff}
#road[data-t=day] .scp{background-image:DAY}#road[data-t=night] .scp{background-image:NIGHT}#road[data-t=day] .scc{background-image:url(car-day.webp)}#road[data-t=night] .scc{background-image:url(car-night.webp)}#road[data-t=day] .scw{background-image:url(wave-day.webp)}#road[data-t=night] .scw{background-image:url(wave-night.webp)}
@container (min-width:481px){#road{--rh:max(var(--hh),16.7cqw)}.scp{aspect-ratio:6}#road[data-t=day] .scp{background-image:WDAY}#road[data-t=night] .scp{background-image:WNIGHT}}
/*end*/'''.replace('WDAY',I('day','w')).replace('WNIGHT',I('night','w')).replace('NIGHT',I('night')).replace('DAY',I('day'))
m=open(V+'more.css').read();m=re.sub(r'\n?/\*scene: .*?/\*end\*/\n?','\n',m,flags=re.S).rstrip()+'\n'+c+'\n';open(V+'more.css','w').write(m);print('css',len(c))
