# збирає кадри: картинки, аркуші з машинкою й рукою робота, дані для scene.js
import json,base64,io,os,sys
from PIL import Image,ImageFilter,ImageChops
import numpy as np
F='fin/';O='../../'
def bloom(im,v):
    # м’яке сяйво від яскравого: вночі сильніше
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255;l=a.max(2,keepdims=True);t=.80 if v=='night' else .97;b=a*np.clip((l-t)/(1-t),0,1);k=im.height/227
    g=sum(np.asarray(Image.fromarray((b*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r*k))).astype(np.float32)/255*w for r,w in((1.2,.35),(3.5,.35),(9,.45)))
    s=.85 if v=='night' else .25;return Image.fromarray((np.clip(1-(1-a)*(1-np.clip(g*s,0,1)),0,1)*255+.5).astype('uint8'))
def save(im,n,q,**k):im.save(O+n,'WEBP',quality=q,method=6,**k);print(n,im.size,os.path.getsize(O+n)//1024,'КБ')
lq={}
for v in('day','night'):
    for m,n,q in(('phone',f'road-{v}.webp',92),('wide',f'road-{v}-wide.webp',88)):
        p=f'{F}{m}-{v}.png'
        if not os.path.exists(p):print('ще немає',p);continue
        im=bloom(Image.open(p),v);save(im,n,q);s=im.resize((32,round(32*im.height/im.width)) if m=='phone' else(64,11),Image.LANCZOS);b=io.BytesIO();s.save(b,'WEBP',quality=60,method=6);lq[m+v]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
        a=np.asarray(im.convert('RGB')).astype(int);print('  верх',a[:6].reshape(-1,3).mean(0).round().astype(int),'біля 14%',a[int(im.height*.14)].mean(0).round().astype(int))
D={}
if os.path.exists(F+'car-day-car.json'):
    R=json.load(open(F+'car-day-car.json'));K=3;n=len(R);sz=[Image.open(f'{F}car-day-{i:02d}.png').size for i in range(n)];W=1024;x=y=h=0;pos=[]
    for i,(w,hh) in enumerate(sz):
        if x+w>W:x=0;y+=h+4;h=0
        pos.append((x,y));x+=w+4;h=max(h,hh)
    Hh=y+h
    for v in('day','night'):
        if not os.path.exists(f'{F}car-{v}-{n-1:02d}.png'):print('ще немає car',v);continue
        s=Image.new('RGBA',(W,Hh))
        for i,p in enumerate(pos):
            a=Image.open(f'{F}car-{v}-{i:02d}.png').convert('RGBA');A=np.asarray(a).copy();al=A[...,3].astype(np.float32);al[al<7]=0;A[...,3]=al
            # край кадру тіні розчиняємо, щоб не було видно прямокутника
            hh,ww=al.shape;m=max(3,int(ww*.10));gx=np.clip(np.minimum(np.arange(ww),np.arange(ww)[::-1])/m,0,1);gy=np.clip(np.arange(hh)/m,0,1);dark=A[...,:3].max(2)<60
            f=gx[None,:]*gy[:,None];A[...,3]=np.where(dark,al*f,al);s.paste(Image.fromarray(A),p)
        save(s,f'car-{v}.webp',84,alpha_quality=88)
    D['S']=[W,Hh];D['car']=[[round(r[1],2),round(r[2],2),round(r[3],2),round(r[4],2),round(r[5],2),round(sz[i][0]/K,2),round(sz[i][1]/K,2),*pos[i]] for i,r in enumerate(R)]
if os.path.exists(F+'wave-day-11.png'):
    for v in('day','night'):
        if not os.path.exists(f'{F}wave-{v}-11.png'):continue
        full=Image.open(f'{F}phone-{v}.png').convert('RGB');fr=[]
        for i in range(12):  # сяйво рахуємо на цілій картинці, щоб не було видно краю кадру
            q=Image.open(f'{F}wave-{v}-{i:02d}.png').convert('RGB');w,h=q.size;g=full.copy();g.paste(q,(949,99));fr.append(bloom(g,v).crop((949,99,949+w,99+h)))
        s=Image.new('RGB',(w*12,h));[s.paste(a,(i*w,0)) for i,a in enumerate(fr)];save(s,f'wave-{v}.webp',84)
    D['wv']=[297,33,w/3,h/3]
j=json.load(open(F+'phone-day.json'));D['sg']={k:[round(v[0]+v[2]/2-1,1),round(v[1]-v[3]/2+1,1)] for k,v in j['signs'].items()}
json.dump(D,open('data.json','w'),separators=(',',':'));json.dump(lq,open('lq.json','w'));print(len(json.dumps(D)),{k:len(v) for k,v in lq.items()})
