# Шапка «Шлях до майбутнього»: сцена в Blender. python scene.py --v day --m phone --k 1 --s 64 --o out.png
import bpy,math,sys,json,random,os,time
import numpy as np
from mathutils import Vector,Matrix,Euler
from mathutils import noise as N
A=sys.argv;arg=lambda k,d:type(d)(A[A.index('--'+k)+1]) if '--'+k in A else d
V=arg('v','day');MODE=arg('m','phone');K=arg('k',1.0);SMP=arg('s',48);OUT=arg('o','out.png');DAY=V=='day'
random.seed(7);np.random.seed(7)
W0,H0=393.,227.;FOV=22.;PITCH=-.4;CAM=Vector((0,-34,7));T11=math.tan(math.radians(FOV/2));cp,sp=math.cos(math.radians(PITCH)),math.sin(math.radians(PITCH))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=S.collection
def lin(h,a=1):
    h=h.lstrip('#');r=[int(h[i:i+2],16)/255 for i in(0,2,4)];return tuple(c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4 for c in r)+(a,)
HAZE=lin('#dcebf7') if DAY else lin('#2b3c6b')
# ---------- матеріали ----------
def mat(n,col,rough=.55,metal=0,coat=0,emit=None,es=0,haze=1,attr=None,sss=0,trans=0,h0=62,h1=300,hm=.86):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;nd=t.nodes;nd.clear();o=nd.new('ShaderNodeOutputMaterial');b=nd.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value=lin(col) if isinstance(col,str) else col;b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.12
    if sss:b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(.5,.35,.2)
    if trans:b.inputs['Transmission Weight'].default_value=trans
    if emit:b.inputs['Emission Color'].default_value=lin(emit);b.inputs['Emission Strength'].default_value=es
    if attr:
        a=nd.new('ShaderNodeAttribute');a.attribute_name=attr;t.links.new(a.outputs['Color'],b.inputs['Base Color'])
    out=b.outputs[0]
    if haze:
        c=nd.new('ShaderNodeCameraData');r=nd.new('ShaderNodeMapRange');r.inputs['From Min'].default_value=h0;r.inputs['From Max'].default_value=h1;r.inputs['To Max'].default_value=hm;r.interpolation_type='SMOOTHSTEP';t.links.new(c.outputs['View Distance'],r.inputs['Value'])
        e=nd.new('ShaderNodeEmission');e.inputs['Color'].default_value=HAZE;e.inputs['Strength'].default_value=1;x=nd.new('ShaderNodeMixShader');t.links.new(r.outputs['Result'],x.inputs[0]);t.links.new(out,x.inputs[1]);t.links.new(e.outputs[0],x.inputs[2]);out=x.outputs[0]
    t.links.new(out,o.inputs[0]);return m
def obj(name,me,m=None,loc=(0,0,0),rot=(0,0,0),sc=(1,1,1),par=None):
    o=bpy.data.objects.new(name,me);C.objects.link(o);o.location=loc;o.rotation_euler=rot;o.scale=sc if hasattr(sc,'__len__') else(sc,)*3
    if m and me.materials.find(m.name)<0:me.materials.append(m)
    if par:o.parent=par
    return o
import bmesh
def bm_mesh(f,name,smooth=True,mod=None):
    b=bmesh.new();f(b);me=bpy.data.meshes.new(name);b.to_mesh(me);b.free()
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return me
def rbox(name,x,y,z,r,seg=6):
    r=min(r,x/2*.98,y/2*.98,z/2*.98)
    def f(b):
        bmesh.ops.create_cube(b,size=1,matrix=Matrix.Diagonal((x,y,z,1)));bmesh.ops.bevel(b,geom=b.edges[:]+b.verts[:],offset=r,segments=seg,profile=.5,affect='EDGES',clamp_overlap=True)
    return bm_mesh(f,name)
def cyl(name,r,h,seg=40,r2=None,bev=0):
    def f(b):
        bmesh.ops.create_cone(b,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
        if bev:bmesh.ops.bevel(b,geom=[e for e in b.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-5],offset=bev,segments=4,profile=.5,affect='EDGES',clamp_overlap=True)
    return bm_mesh(f,name)
def ball(name,r,sub=4,amp=0,fr=1,sq=1):
    def f(b):
        bmesh.ops.create_icosphere(b,subdivisions=sub,radius=r)
        for v in b.verts:
            if amp:v.co*=1+amp*N.noise(v.co*fr)
            v.co.z*=sq
    return bm_mesh(f,name)
def tube(name,pts,r,m,par=None,cyc=False,res=12):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=6;c.resolution_u=res;c.use_fill_caps=True;s=c.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
    for p,q in zip(s.bezier_points,pts):p.co=q;p.handle_left_type=p.handle_right_type='AUTO'
    s.use_cyclic_u=cyc;c.materials.append(m);o=bpy.data.objects.new(name,c);C.objects.link(o)
    if par:o.parent=par
    return o
# ---------- камера й екранні координати (у пікселях шапки 393x227) ----------
def ray(px,py):
    u=(px-W0/2)/(H0/2)*T11;v=(1-2*py/H0)*T11;return Vector((u,cp-v*sp,sp+v*cp)).normalized()
def proj(p):
    d=Vector(p)-CAM;f=d.y*cp+d.z*sp;v=(-d.y*sp+d.z*cp)/f/T11;u=d.x/f/T11;return W0/2+u*H0/2,(1-v)*H0/2,f
unit=lambda dist:2*T11*dist/H0      # скільки одиниць сцени в одному пікселі на цій відстані
# ---------- рельєф ----------
def fb(x,y,s,o=3):
    v=0;a=1;t=0
    for i in range(o):v+=a*N.noise(Vector((x*s,y*s,3.7+i*9)));t+=a;a*=.5;s*=2.1
    return v/t
def z0(x,y):
    t=y/21.
    if t<=0:z=7.3*t*.75
    elif t<1:z=7.3*(t+.055*math.sin(2*math.pi*t))
    else:z=7.3-.42*(y-21)**1.25*(.65 if y<26 else 1)
    k=.60+.40*math.exp(-((x-3.2)/12.5)**2)
    if z>0:z*=k
    return z+.55*fb(x,y,.085)*min(1,max(.15,(y+6)/14))
def hit(px,py,f=z0):
    d=ray(px,py);t=20.
    while t<120:
        p=CAM+d*t
        if p.z<f(p.x,p.y):
            a,b=t-.4,t
            for _ in range(18):
                m=(a+b)/2;q=CAM+d*m
                if q.z<f(q.x,q.y):b=m
                else:a=m
            return CAM+d*b
        t+=.4
    return CAM+d*60
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d as gf
PT=json.loads(arg('pt','')) if arg('pt','') else [(182,310,98),(206,254,88),(241,223,74),(263,199,60),(243,176.5,47),(190,158,36),(157,142,28),(181,128.5,22),(228,119,17.5),(270,110,14)]
P3=[];
for px,py,w in PT:
    p=hit(px,py);P3.append((p.x,p.y,w*unit((p-CAM).length)))
P3=np.array(P3);s=np.r_[0,np.cumsum(np.hypot(*np.diff(P3[:,:2],axis=0).T))];cs=CubicSpline(s,P3);NS=420;ss=np.linspace(0,s[-1],NS);R=cs(ss)
SG_=arg('sm',18.);R[:,0]=gf(R[:,0],SG_,mode='nearest');R[:,1]=gf(R[:,1],SG_,mode='nearest')
RZ=gf(np.array([z0(x,y) for x,y,_ in R]),9);RW=np.maximum(.6,gf(R[:,2],8));RX,RY=R[:,0],R[:,1]
TX=np.gradient(RX);TY=np.gradient(RY);ln=np.hypot(TX,TY);TX/=ln;TY/=ln
RS=np.array([proj((x,y,z))[:2] for x,y,z in zip(RX,RY,RZ)])
# внутрішній край на крутому повороті не має складатися сам на себе
_dx,_dy=gf(np.gradient(RX),3),gf(np.gradient(RY),3);_k=(_dx*np.gradient(_dy)-_dy*np.gradient(_dx))/(_dx**2+_dy**2)**1.5;RAD=1/np.maximum(1e-6,np.abs(_k));SIDE=np.sign(_k)
if MODE=='lamps':  # де ліхтар не стоятиме перед машинкою: малюнок машинки завжди лежить зверху
    J=json.load(open('fin/car-day-car.json'));a_=next(i for i in range(NS) if RS[i,1]<209);b_=next(i for i in range(NS) if RS[i,1]<115.5)
    for t in np.arange(.22,.985,.02):
        for side in(1,-1):
            i=int(t*(NS-1));x,y=RX[i]+TY[i]*side*.66*RW[i],RY[i]-TX[i]*side*.66*RW[i];z=z0(x,y);h=2.5*RW[i]/3.;b=proj((x,y,z));u=proj((x,y,z+h));bad=0
            for c in J:
                j=a_+(b_-a_)*c[0];f=proj((RX[int(j)],RY[int(j)],RZ[int(j)]))[2];w=c[3]
                if b[2]<f-.2 and u[0]>c[1]-w*.62 and u[0]<c[1]+w*.62 and u[1]<c[2]+w*.4 and b[1]>c[2]-w*.95:bad+=1
            print(round(t,2),side,'екран',[round(q) for q in b[:2]],'висота',round(b[1]-u[1]),'заважає' if bad else 'ок',bad)
    sys.exit()
if MODE=='path':
    for i in range(0,NS,12):
        if RS[i,1]<232:print(i,'екран',RS[i].round(),'ширина',round(RW[i],2),'радіус',round(RAD[i],2),'запас',round(RAD[i]/(RW[i]*.62),2))
    sys.exit()
def zt(x,y,z=None):
    z=z0(x,y) if z is None else z;d=np.hypot(RX-x,RY-y);i=int(d.argmin());h=RW[i]/2*1.12;t=min(1,max(0,(d[i]-h)/(1.0+RW[i]*.35)));t=t*t*(3-2*t);return(RZ[i]-.07)*(1-t)+z*t,d[i]-RW[i]/2
def road_dist(x,y):
    d=np.hypot(RX-x,RY-y);i=int(d.argmin());return d[i]-RW[i]/2
def grid(name,xs,ys,zf,colf,m):
    nx,ny=len(xs),len(ys);v=np.zeros((nx*ny,3));c=np.ones((nx*ny,4));k=0
    for y in ys:
        for x in xs:
            z,q=zf(x,y);v[k]=(x,y,z);c[k,:3]=colf(x,y,z,q);k+=1
    f=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
    me=bpy.data.meshes.new(name);me.from_pydata(v.tolist(),[],f);me.polygons.foreach_set('use_smooth',[True]*len(f));a=me.color_attributes.new('Col','FLOAT_COLOR','POINT');a.data.foreach_set('color',c.ravel());return obj(name,me,m)
mix=lambda a,b,t:tuple(p+(q-p)*t for p,q in zip(a,b))
G1,G2,G3,G4,SAND=[lin(h)[:3] for h in(('#7fce5e','#4fae58','#b7e06b','#2f8f56','#e9cf9b') if DAY else('#5aa06a','#3b7f62','#7fb27a','#2a6457','#a89a86'))]
def gcol(x,y,z,q):
    a=.5+.9*fb(x,y,.11);b=.5+1.1*fb(x+40,y-9,.3,2);c=mix(G2,G1,min(1,max(0,a)));c=mix(c,G3,min(.75,max(0,(b-.55)*1.5)));c=mix(c,G4,min(.6,max(0,(.36-a)*2)))
    if q is not None and q<1.1:c=mix(SAND,c,min(1,max(0,(q-.12)/.55)))
    return c
MG=mat('grass',(1,1,1,1),.8,attr='Col',sss=0)
ys=np.r_[np.linspace(-9,24,150),np.linspace(24.5,46,26)];xs=np.r_[np.linspace(-78,-24,54)[:-1],np.linspace(-24,26,250),np.linspace(26,80,54)[1:]]
grid('hill',xs,ys,zt,gcol,MG)
# дальні пагорби й гори
def ridge(name,y0,y1,h,seed,cols,base,m,amp=1,x0=-330,x1=330,nx=170,ny=26,dip=None):
    A1,B1=[lin(q)[:3] for q in cols]
    def zf(x,y):
        t=(y-y0)/(y1-y0);e=math.sin(math.pi*min(1,max(0,t)))**.7;r=.55+.45*math.sin(x*.021*amp+seed)+.55*N.noise(Vector((x*.018*amp,seed,0)))+.22*N.noise(Vector((x*.05*amp,seed+5,y*.03)))
        if dip:r*=1-dip[2]*math.exp(-((x-dip[0])/dip[1])**2)
        return base+h*e*max(.08,r),None
    grid(name,np.linspace(x0,x1,nx),np.linspace(y0,y1,ny),zf,lambda x,y,z,q:mix(A1,B1,min(1,max(0,(z-base)/h+.35*fb(x,y,.05)))),m)
MF=mat('far',(1,1,1,1),.9,attr='Col',h0=60,h1=330,hm=.9)
ridge('mid1',40,74,9.2,1.4,('#4aa56a','#86cf74') if DAY else('#2f6a62','#4d8a74'),-3,MF,1.5,-150,150)
ridge('mid2',72,128,14.5,4.3,('#5cb088','#9ad79a') if DAY else('#2f5f74','#4c7f92'),-3,MF,1.05,-220,220,dip=(30,46,.55))
def peaks(name,y0,y1,h,seed,cols,base,x0,x1,nx,ny,dip,sc):
    A1,B1,D1=[lin(q)[:3] for q in cols]
    def zf(x,y):
        t=(y-y0)/(y1-y0);e=max(0,1-abs(t*2-1))**.8;v=0;a=1;f=sc;n=0
        for i in range(5):q=1-abs(N.noise(Vector((x*f+seed,y*f*1.1,seed+i*7))));v+=a*q**3;n+=a;a*=.5;f*=2.05
        r=v/n*(.75+.35*N.noise(Vector((x*.006+seed,1.7,3))))
        for c in dip:r*=1-c[2]*math.exp(-((x-c[0])/c[1])**2)
        return base+h*e*r*1.55,None
    def cf(x,y,z,q):
        k=(z-base)/h;s=min(1,max(0,(k-.50+.22*fb(x,y,.03))*4));return mix(mix(A1,D1,min(1,max(0,k*1.4))),B1,s)
    grid(name,np.linspace(x0,x1,nx),np.linspace(y0,y1,ny),zf,cf,m=MM)
MM=mat('mount',(1,1,1,1),.95,attr='Col',h0=120,h1=620,hm=.86)
peaks('p1',330,470,74,5.1,('#6fa0d2','#ffffff','#8bb4de') if DAY else('#2c4573','#8fa8d6','#3b5a8e'),-14,-820,820,420,46,((110,150,.62),),.0125)
peaks('p2',250,330,40,9.7,('#5f98b8','#f4fbff','#7db2cc') if DAY else('#27406b','#7f98c8','#355283'),-12,-620,620,320,30,((90,120,.8),(-95,60,.35)),.018)
# ---------- дорога ----------
MR=mat('road','#3b4654' if DAY else '#2c3644',.62,coat=.12);ML=mat('line','#ffffff',.5,emit=None if DAY else '#dfe9ff',es=.25);MK=mat('kerb','#f2dfb8' if DAY else '#b9ae98',.8)
def strip(name,off,m,up=.0,i0=0,i1=NS-1):
    v=[];n=len(off)
    for i in range(i0,i1+1):
        for o,dz in off:
            q=o*RW[i]
            lim=RAD[i]*.96
            if q*-SIDE[i]>lim:q=-SIDE[i]*lim
            v.append((RX[i]+TY[i]*q,RY[i]-TX[i]*q,RZ[i]+up*RW[i]+dz*RW[i]))
    f=[(a*n+j,a*n+j+1,(a+1)*n+j+1,(a+1)*n+j) for a in range(i1-i0) for j in range(n-1)];me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.polygons.foreach_set('use_smooth',[True]*len(f));return obj(name,me,m)
strip('kerb',[(-.62,-.08),(-.575,.012),(-.5,.022),(.5,.022),(.575,.012),(.62,-.08)],MK)
strip('road',[(-.505,.0),(-.49,.034),(0,.04),(.49,.034),(.505,.0)],MR)
strip('l1',[(-.45,.0),(-.418,.0)],ML,.0395);strip('l2',[(.418,.0),(.45,.0)],ML,.0395)
# рисочки: однакові на екрані, тож крок росте разом із шириною
i=6;acc=0
while i<NS-8:
    L=RW[i]*.42;j=i;q=0
    while j<NS-2 and q<L:q+=math.hypot(RX[j+1]-RX[j],RY[j+1]-RY[j]);j+=1
    strip(f'd{i}',[(-.03,0),(.03,0)],ML,.0425,i,j);q=0
    while j<NS-2 and q<L*.85:q+=math.hypot(RX[j+1]-RX[j],RY[j+1]-RY[j]);j+=1
    i=j+1
# ---------- знаки ----------
MB=mat('blue','#0f63d6',.32,coat=.6,emit='#0f63d6',es=.22 if DAY else .30);MW=mat('white','#ffffff',.4,emit='#ffffff',es=.22 if DAY else .8);MP=mat('post','#93a1ad',.35,.7)
FONT=bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'overpass800.ttf'));SG={}
def face(p):  # поворот до камери навколо вертикалі
    return math.atan2(p.x-CAM.x,p.y-CAM.y)
def sign(txt,bx,by,up,w,tilt=0):
    p=hit(bx,by);p.z=zt(p.x,p.y)[0];d=(p-CAM).length;u=unit(d);e=bpy.data.objects.new('sg'+txt,None);C.objects.link(e);e.location=p;e.rotation_euler=(0,0,-face(p)+tilt);e.scale=(u,)*3
    h=w*.5;obj('po',cyl('po',1.5,up+h*.5,20),MP,(0,1.6,(up+h*.5)/2-1),par=e)
    obj('bd',rbox('bd',w,2.6,h,3.4,6),MW,(0,0,up),par=e).scale=(1,1,1);obj('bf',rbox('bf',w-3.4,2.6,h-3.4,2.3,6),MB,(0,-.55,up),par=e)
    c=bpy.data.curves.new('t'+txt,'FONT');c.body=txt;c.font=FONT;c.size=h*.86;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.35;c.bevel_depth=.08;o=bpy.data.objects.new('t'+txt,c);C.objects.link(o);c.materials.append(MW);o.parent=e;o.location=(0,-1.95,up-h*.03);o.rotation_euler=(math.pi/2,0,0);SG[txt]=(bx,by-up,w,h)
sign('2027',140,206,27,47,.10);sign('2028',322,196,25,43,-.12);sign('2029',103,153,22.5,38,.10);sign('2030',217,113.5,17.5,33,.05);sign('2031',345,126.5,18.5,34,-.10)
# ---------- робот ----------
SH=mat('shell','#fbf6ec',.28,coat=.7,sss=.08);JN=mat('joint','#54657a',.35,.35);OR=mat('orange','#ff7a33',.3,coat=.6);VI=mat('visor','#0e2036',.08,coat=1);EY=mat('eye','#5ff0ff',.3,emit='#5ff0ff',es=3.2 if DAY else 7);BL=mat('chest','#1c74e8',.3,coat=.6)
def robot(px,py,hp,turn=.22,wave=0.):
    p=hit(px,py);p.z=max(zt(p.x,p.y)[0],p.z)+.04;u=unit((p-CAM).length)*hp/7.;e=bpy.data.objects.new('robot',None);C.objects.link(e);e.location=p;e.scale=(u,)*3;e.rotation_euler=(0,0,-face(p)+turn)
    for x in(-.72,.72):obj('ft',rbox('ft',1.2,1.7,.62,.3),OR,(x,-.18,.31),par=e);obj('lg',cyl('lg',.36,1.1,32),JN,(x,0,1.0),par=e)
    obj('rbd',rbox('rb',3.0,2.35,2.7,.98,10),SH,(0,0,2.75),par=e);obj('blt',rbox('blt',3.04,2.4,.3,.15),JN,(0,0,1.86),par=e)
    obj('cp',cyl('cp',.52,.22,48,bev=.06),BL,(0,-1.15,3.02),(math.pi/2,0,0),par=e);obj('cl',cyl('cl',.27,.28,40,bev=.05),EY,(0,-1.18,3.02),(math.pi/2,0,0),par=e)
    obj('nk',cyl('nk',.46,.5,32),JN,(0,0,4.2),par=e);hd=bpy.data.objects.new('hd',None);C.objects.link(hd);hd.parent=e;hd.location=(0,0,5.3);hd.rotation_euler=(.03,.07,0)
    obj('he',rbox('he',3.35,2.5,2.15,.92,10),SH,(0,0,0),par=hd);obj('vi',rbox('vi',2.6,.5,1.35,.24,8),VI,(0,-1.08,-.03),par=hd)
    for x in(-.62,.62):tube('ey',[(x-.25,-1.36,-.02),(x,-1.38,.24),(x+.25,-1.36,-.02)],.085,EY,hd)
    tube('sm',[(-.24,-1.36,-.32),(0,-1.38,-.42),(.24,-1.36,-.32)],.055,EY,hd)
    for x in(-1.72,1.72):obj('er',cyl('er',.55,.36,40,bev=.1),OR,(x,0,0),(0,math.pi/2,0),par=hd)
    obj('an',cyl('an',.07,.75,16),JN,(.0,0,1.4),par=hd);obj('ab',ball('ab',.25,3),OR if DAY else mat('ab','#ff7a33',.3,emit='#ff7a33',es=6),(0,0,1.85),par=hd)
    tube('a1',[(-1.45,0,3.55),(-2.15,-.15,2.9),(-2.2,-.35,1.95)],.31,JN,e);obj('h1',ball('h1',.5,4),SH,(-2.2,-.42,1.62),par=e);obj('s1',ball('s1',.5,4),OR,(-1.5,0,3.5),par=e)
    w=wave;hx,hz=2.75+.55*math.sin(w),5.15+.18*math.cos(w);tube('a2',[(1.45,0,3.5),(2.45,-.1,3.75),(hx,-.2,hz)],.31,JN,e);obj('h2',ball('h2',.54,4),SH,(hx+.02,-.22,hz+.35),par=e);obj('s2',ball('s2',.5,4),OR,(1.5,0,3.5),par=e)
    for a in(-.62,0.,.62):obj('fg',rbox('fg',.27,.27,.56,.13),SH,(hx+.02+math.sin(a+.12*math.sin(w))*.62,-.22,hz+.35+math.cos(a)*.62),(0,a,0),par=e)
    return e
robot(285,115.5,78);RB={'robot','hd','ft','lg','rbd','blt','cp','cl','nk','he','vi','ey','sm','er','an','ab','a1','h1','s1','a2','h2','s2','fg'}
# ---------- машинка ----------
CB=mat('car','#ff5a36',.22,coat=1);GL=mat('glass','#17324a',.05,coat=1);TY=TYR=None
TR=mat('tyre','#20262e',.75);HB=mat('hub','#e6edf2',.3,.6);RL=mat('tail','#ff2b2b',.3,emit='#ff2b2b',es=1.2 if DAY else 9);HL=mat('head','#fff2cc',.2,emit='#fff2cc',es=1 if DAY else 14);BG=mat('bag','#b9773d',.6);BG2=mat('bag2','#2aa198',.7);CR=mat('chrome','#dfe7ec',.18,.9)
from math import pi
TY=np.gradient(RY);TY/=ln if False else np.hypot(np.gradient(RX),np.gradient(RY))
CARE=None
def car(t):
    global CARE
    e=bpy.data.objects.new('car',None);C.objects.link(e);CARE=e
    P=lambda n,me,m,l,r=(0,0,0):obj(n,me,m,l,r,par=e)
    P('b',rbox('cb',2.1,3.7,.82,.36,8),CB,(0,0,.74));P('b2',rbox('cb2',2.02,1.25,.34,.16,6),CB,(0,1.05,1.12));P('c',rbox('cc',1.72,2.05,.98,.42,8),CB,(0,-.28,1.42))
    P('gr',rbox('gr',1.4,.12,.5,.05,4),GL,(0,-1.29,1.5),(.17,0,0));P('gf',rbox('gf',1.42,.12,.5,.05,4),GL,(0,.72,1.5),(-.3,0,0))
    for x in(-1,1):
        P('gs',rbox('gs',.1,1.45,.46,.05,4),GL,(x*.85,-.28,1.52));P('tl',rbox('tl',.42,.12,.24,.05,4),RL,(x*.72,-1.86,.86));P('hl',rbox('hl',.44,.14,.28,.06,4),HL,(x*.7,1.84,.86))
        for y in(-1.15,1.15):P('w',cyl('w',.46,.36,36,bev=.09),TR,(x*.95,y,.46),(0,pi/2,0));P('hb',cyl('hb',.25,.39,28,bev=.04),HB,(x*.96,y,.46),(0,pi/2,0))
    P('bp',rbox('bp',1.9,.22,.22,.1,4),CR,(0,-1.86,.5));P('pl',rbox('pl',.62,.06,.22,.02,2),MW,(0,-1.93,.74))
    for x in(-.62,.62):P('rk',rbox('rk',.07,1.5,.07,.03,3),CR,(x,-.28,1.98))
    P('b1',rbox('b1',1.15,.95,.42,.12,5),BG,(0,-.5,2.2));P('b1s',rbox('b1s',.12,.98,.44,.03,3),MW,(-.28,-.5,2.2));P('b1t',rbox('b1t',.12,.98,.44,.03,3),MW,(.28,-.5,2.2));P('rl',cyl('rl',.22,1.2,28,bev=.08),BG2,(0,.18,2.2),(0,pi/2,0));place(t);return e
def place(t):
    i=min(NS-3,max(2,t*(NS-1)));a=int(i);f=i-a;g=lambda q:q[a]*(1-f)+q[a+1]*f;x,y,z,w=g(RX),g(RY),g(RZ),g(RW);b=min(NS-1,a+6);c=max(0,a-6);dx,dy,dz=RX[b]-RX[c],RY[b]-RY[c],RZ[b]-RZ[c];h=math.hypot(dx,dy)
    k=w*.46/2.1;CARE.scale=(k,)*3;CARE.location=(x,y,z+.042*w);CARE.rotation_euler=Euler((math.atan2(dz,h),0,-math.atan2(dx,dy)),'XYZ');q=proj((x,y,z+.04*w));return q[0],q[1],w*.46/unit(q[2])
# ---------- дерева ----------
TK=mat('trunk','#8a5a3c',.8);L1=[mat('lf'+str(i),c,.75,sss=0) for i,c in enumerate(('#3f9e58','#58b45c','#7cc85f','#2f8a5a') if DAY else('#2c6a58','#357a62','#4a8a66','#255a52'))];L2=mat('blos','#ffb3a1' if DAY else '#b98a9c',.75)
def conifer(v):
    def f(b):
        for i,(r,z,h) in enumerate(((1.0,1.35,1.5),(.8,2.15,1.35),(.56,2.9,1.25))):bmesh.ops.create_cone(b,cap_ends=True,segments=24,radius1=r,radius2=.06,depth=h,matrix=Matrix.Translation((0,0,z)))
        bmesh.ops.bevel(b,geom=[e for e in b.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-4 and e.verts[0].co.xy.length>.3],offset=.14,segments=4,profile=.5,affect='EDGES',clamp_overlap=True)
    return bm_mesh(f,'cf')
CF=[conifer(0).copy() for _ in L1];RT=[ball('rt',1.15,3,.35,1.1,1.0) for _ in L1];TM=cyl('tm',.17,1.1,12);BU=[ball('bu',.7,3,.4,1.7,.72) for _ in L1];FT=ball('fbt',1.05,3,.35,1.2,1.0)
for a,b,c,m in zip(CF,RT,BU,L1):a.materials.append(m);b.materials.append(m);c.materials.append(m)
FT.materials.append(L2);TM.materials.append(TK)
KEEP=[(q[0]-q[2]/2-3,q[1]-q[3]/2-3,q[0]+q[2]/2+3,q[1]+q[3]/2+16) for q in SG.values()]+[(246,30,322,121)]
def clear(px,py,wp,hp):
    if px+wp/2>0 and px-wp/2<393:
        for a,b,c,d in KEEP:
            if px+wp/2>a and px-wp/2<c and py>b and py-hp<d:return False
    m=(RS[:,1]<py+2)&(RS[:,1]>py-hp-2)
    if m.any():
        ww=RW[m]/np.array([unit(proj((RX[i],RY[i],RZ[i]))[2]) for i in np.where(m)[0]])/2*1.25
        if (np.abs(RS[m,0]-px)<ww+wp/2+1.5).any():return False
    return True
cnt=0;pl=[]
def tree(px,py,kind,hp,col,rot):
    global cnt
    p=hit(px,py);
    if p.y>25 or road_dist(p.x,p.y)<.35:return
    if not clear(px,py,hp*.62 if kind else hp*.7,hp):return
    if any(abs(px-a)<(hp+h)*.17 and abs(py-b)<(hp+h)*.10 for a,b,h in pl):return
    pl.append((px,py,hp));p.z=zt(p.x,p.y)[0]-.06;u=unit((p-CAM).length)*hp
    if kind==0:obj('tr',CF[col],None,p,(0,0,rot),u/3.5);obj('tk',TM,None,p+Vector((0,0,u/3.5*.35)),(0,0,0),u/3.5)
    elif kind==1:obj('tr',RT[col],None,p+Vector((0,0,u*.62)),(rot*.2,0,rot),u/3.0);obj('tk',TM,None,p+Vector((0,0,u*.2)),(0,0,0),u/2.7)
    elif kind==2:obj('bu',BU[col],None,p+Vector((0,0,u*.28)),(0,0,rot),u/1.3)
    else:obj('tr',FT,None,p+Vector((0,0,u*.62)),(rot*.2,0,rot),u/3.0);obj('tk',TM,None,p+Vector((0,0,u*.2)),(0,0,0),u/2.7)
    cnt+=1
# великі дерева тримають краї кадру
for q in((22,231,0,70,3,.3),(58,226,1,46,1,1),(4,214,1,52,2,2),(86,224,2,16,2,1),(376,232,0,66,0,.7),(350,229,1,40,2,.4),(398,216,1,50,1,1.4),(312,224,2,15,1,2),(330,214,3,30,0,1)):tree(*q)
for _ in range(900):
    px=random.uniform(-330,720) if random.random()<.45 else random.uniform(-20,413);py=random.uniform(112,222);p=hit(px,py)
    if fb(p.x,p.y,.16,2)<.02+.25*random.random():continue
    d=(p-CAM).length;b=(py-100)/125;kind=random.choices((0,1,2,3),(5,4,4,.7))[0];tree(px,py,kind,(13+34*b)*random.uniform(.75,1.15)*(.38 if kind==2 else 1),random.randrange(4),random.uniform(0,6))
# квіти й камінці
FW=[mat('fw'+str(i),c,.6,emit=c,es=.15) for i,c in enumerate(('#fff3b0','#ffffff','#ff9d8a','#ffd34d'))];FM=[ball('fm',.09,2,sq=.7) for _ in FW];[a.materials.append(b) for a,b in zip(FM,FW)];ST=ball('st',.32,2,.6,1.6,.7);ST.materials.append(mat('stone','#c9ced2' if DAY else '#7f8ea3',.85))
for _ in range(620):
    px,py=random.uniform(-60,460),random.uniform(140,226);p=hit(px,py);q=road_dist(p.x,p.y)
    if q<.3 or fb(p.x+9,p.y,.33,2)<.03:continue
    p.z=zt(p.x,p.y)[0]
    if random.random()<.045:obj('st',ST,None,p,(0,0,random.uniform(0,6)),random.uniform(.35,.95))
    else:obj('fl',random.choice(FM),None,p+Vector((0,0,.1)),(0,0,0),random.uniform(.6,1.15))
# ---------- місто майбутнього ----------
def tower(col,win):
    m=mat('tw'+col+win,col,.22,.25,coat=.5,h0=60,h1=330,hm=.62 if DAY else .5);t=m.node_tree;nd=t.nodes;b=next(x for x in nd if x.type=='BSDF_PRINCIPLED');g=nd.new('ShaderNodeNewGeometry');s=nd.new('ShaderNodeSeparateXYZ');t.links.new(g.outputs['Position'],s.inputs[0])
    if DAY:
        w=nd.new('ShaderNodeMath');w.operation='FRACT';d=nd.new('ShaderNodeMath');d.operation='DIVIDE';d.inputs[1].default_value=1.5;t.links.new(s.outputs[2],d.inputs[0]);t.links.new(d.outputs[0],w.inputs[0]);r=nd.new('ShaderNodeValToRGB');r.color_ramp.interpolation='CONSTANT';r.color_ramp.elements[0].color=lin(win);r.color_ramp.elements[1].position=.58;r.color_ramp.elements[1].color=lin(col);t.links.new(w.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],b.inputs['Base Color'])
    else:
        # вікна: сітка поверхів, світиться приблизно третина, кожне зі своєю яскравістю
        M=lambda op,a=None,b=None:(lambda n:(setattr(n,'operation',op),[t.links.new(q,n.inputs[k]) if hasattr(q,'node') else setattr(n.inputs[k],'default_value',q) for k,q in enumerate((a,b)) if q is not None],n.outputs[0])[-1])(nd.new('ShaderNodeMath'))
        u=M('DIVIDE',M('ADD',s.outputs[0],M('MULTIPLY',s.outputs[1],1.27)),1.15);h=M('DIVIDE',s.outputs[2],1.7);cu,cz=M('FLOOR',u),M('FLOOR',h);fu,fz=M('FRACT',u),M('FRACT',h)
        c=nd.new('ShaderNodeCombineXYZ');t.links.new(cu,c.inputs[0]);t.links.new(cz,c.inputs[1]);oi=nd.new('ShaderNodeObjectInfo');t.links.new(oi.outputs['Random'],c.inputs[2]);n=nd.new('ShaderNodeTexWhiteNoise');n.noise_dimensions='3D';t.links.new(c.outputs[0],n.inputs['Vector'])
        on=M('MULTIPLY',M('GREATER_THAN',n.outputs['Value'],.60),M('MULTIPLY',M('MULTIPLY',M('GREATER_THAN',fu,.2),M('LESS_THAN',fu,.82)),M('MULTIPLY',M('GREATER_THAN',fz,.24),M('LESS_THAN',fz,.78))))
        r=nd.new('ShaderNodeValToRGB');r.color_ramp.interpolation='CONSTANT';e=r.color_ramp.elements;e[0].color=lin('#ffcc80');e[1].position=.90;e[1].color=lin('#9fe6ff');t.links.new(n.outputs['Value'],r.inputs[0]);t.links.new(r.outputs[0],b.inputs['Emission Color']);sc=nd.new('ShaderNodeSeparateColor');t.links.new(n.outputs['Color'],sc.inputs[0]);t.links.new(M('MULTIPLY',on,M('ADD',M('MULTIPLY',sc.outputs[1],1.5),.35)),b.inputs['Emission Strength'])
    return m
TW=[tower(a,b) for a,b in((('#e9f2f8','#8fc3e6'),('#cfe6f5','#6fb0dd'),('#f7ead8','#a9c9dc'),('#bfe3ea','#5fb4c8')) if DAY else(('#2b4672','a'),('#35558a','b'),('#263c66','c'),('#3a4f8c','d')))]
def city():
    q=[]
    for i in range(64):
        x=random.uniform(2,150);y=random.uniform(150,240);c=math.exp(-((x-36)/26)**2);h=8+random.uniform(3,10)+26*c*random.uniform(.55,1.1);w=random.uniform(3.2,6.4)
        if any(abs(x-a)<(w+b)*.46 and abs(y-d)<14 for a,b,d in q):continue
        q.append((x,w,y));m=random.choice(TW);k=random.random()
        if k<.45:obj('tw',rbox('tw',w,w,h,w*.28,5),m,(x,y,h/2-3),(0,0,random.uniform(-.5,.5)))
        elif k<.8:obj('tw',cyl('tw',w*.52,h,40,bev=w*.16),m,(x,y,h/2-3))
        else:obj('tw',cyl('tw',w*.62,h*1.12,40,r2=w*.2,bev=w*.06),m,(x,y,h*.56-3));obj('sp',cyl('sp',.16,6,10),MP,(x,y,h*1.12-1))
    # головна вежа з кільцями
    x,y=26,178;h=44;obj('mt',cyl('mt',2.6,h,48,r2=1.0,bev=.3),TW[0],(x,y,h/2-3));obj('mb',ball('mb',2.5,4,sq=.62),TW[1],(x,y,h-4));obj('mn',cyl('mn',.2,9,12),MP,(x,y,h+1));RG=mat('ring','#ffffff',.2,emit='#7fe8ff',es=.9 if DAY else 7,h1=420)
    for z,r in((h-12,4.4),(h-20,3.6)):tube('rg',[(x+r*math.cos(a),y+r*math.sin(a),z) for a in np.linspace(0,2*pi,9)[:-1]],.3,RG,cyc=True)
city()
# ---------- хмари ----------
CL=mat('cloud','#ffffff' if DAY else '#5d6f9e',.95,emit='#fff4e6' if DAY else '#46578a',es=.42 if DAY else .28,haze=0,sss=0)
def cloud(px,py,wp,y,seed):
    r=random.Random(seed);d=ray(px,py);p=CAM+d*((y-CAM.y)/d.y);u=unit((p-CAM).length)*wp;mb=bpy.data.metaballs.new('cl'+str(seed));mb.resolution=u*.03;mb.render_resolution=u*.022;mb.threshold=.25
    n=9
    for i in range(n):
        t=i/(n-1)*2-1;e=mb.elements.new();e.co=(t*u*.42+r.uniform(-.02,.02)*u,r.uniform(-.09,.09)*u,(1-abs(t)**1.6)*u*.10*r.uniform(.3,1.3));e.radius=u*(.105+.115*(1-abs(t)**1.4)*r.uniform(.75,1.15))
    o=bpy.data.objects.new('cl'+str(seed),mb);C.objects.link(o);o.location=p;mb.materials.append(CL);o.scale=(1,1,.86)
for q in((214,27,58,170,1),(372,84,74,190,2),(330,20,46,230,6),(66,112,78,210,3),(-70,52,96,190,4),(500,40,110,190,5),(-250,84,120,200,7),(660,80,130,200,8)):cloud(*q)
# ---------- ліхтарі (вночі світять) ----------
LG=mat('lampg','#fff0c2',.3,emit='#ffd98a',es=.4 if DAY else 26);LP=mat('lampp','#6c7a88',.4,.5)
def lamp(t,side):
    i=int(t*(NS-1));o=side*.66;x,y=RX[i]+(RY[min(NS-1,i+1)]-RY[i-1])/max(1e-6,math.hypot(RX[min(NS-1,i+1)]-RX[i-1],RY[min(NS-1,i+1)]-RY[i-1]))*o*RW[i],RY[i]-(RX[min(NS-1,i+1)]-RX[i-1])/max(1e-6,math.hypot(RX[min(NS-1,i+1)]-RX[i-1],RY[min(NS-1,i+1)]-RY[i-1]))*o*RW[i];z=zt(x,y)[0];k=RW[i]/3.
    h=2.2*k;obj('lp',cyl('lp',.055*k,h,12),LP,(x,y,z+h/2));obj('lb',ball('lb',.2*k,3),LG,(x,y,z+h+.1*k))
    if not DAY:l=bpy.data.lights.new('ll','POINT');l.energy=120*k*k;l.color=(1,.74,.42);l.shadow_soft_size=.2*k;q=bpy.data.objects.new('ll',l);C.objects.link(q);q.location=(x,y,z+h+.35*k)
for t,s_ in((.30,1),(.46,1),(.62,-1),(.70,-1),(.85,-1),(.94,-1)):lamp(t,s_)  # лише там, де ліхтар не стоїть перед машинкою (перевірка: --m lamps)
# ---------- світло й небо ----------
def sun(d,e,c,ang):
    l=bpy.data.lights.new('sun','SUN');l.energy=e;l.color=c;l.angle=math.radians(ang);o=bpy.data.objects.new('sun',l);C.objects.link(o);o.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler()
if DAY:sun((.66,.46,-.56),4.6,(1,.84,.60),1.8)
else:sun((-.40,.50,-.62),1.15,(.60,.74,1),3)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;t=w.node_tree;nd=t.nodes;nd.clear();o=nd.new('ShaderNodeOutputWorld');b=nd.new('ShaderNodeBackground');tc=nd.new('ShaderNodeTexCoord');sx=nd.new('ShaderNodeSeparateXYZ');r=nd.new('ShaderNodeValToRGB');t.links.new(tc.outputs['Generated'],sx.inputs[0]);mr=nd.new('ShaderNodeMapRange');mr.inputs['From Min'].default_value=-.02;mr.inputs['From Max'].default_value=.42;t.links.new(sx.outputs[2],mr.inputs[0]);t.links.new(mr.outputs[0],r.inputs[0])
SK=((0,'#ffe3bd'),(.10,'#fff0da'),(.24,'#cdeafc'),(.44,'#86ccfb'),(1,'#3f97ee')) if DAY else((0,'#7a5a94'),(.10,'#4d4f8f'),(.24,'#27407a'),(.46,'#142a55'),(1,'#0a1836'))
cr=r.color_ramp;cr.elements[0].position,cr.elements[0].color=SK[0][0],lin(SK[0][1]);cr.elements[1].position,cr.elements[1].color=SK[-1][0],lin(SK[-1][1])
for p,c in SK[1:-1]:q=cr.elements.new(p);q.color=lin(c)
col=r.outputs[0]
if not DAY:
    vo=nd.new('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=95;t.links.new(tc.outputs['Generated'],vo.inputs['Vector']);r2=nd.new('ShaderNodeValToRGB');r2.color_ramp.elements[0].color=(1,1,1,1);r2.color_ramp.elements[1].position=.055;r2.color_ramp.elements[1].color=(0,0,0,1);t.links.new(vo.outputs['Distance'],r2.inputs[0]);ad=nd.new('ShaderNodeMixRGB');ad.blend_type='ADD';ad.inputs[0].default_value=.9;t.links.new(col,ad.inputs[1]);t.links.new(r2.outputs[0],ad.inputs[2]);col=ad.outputs[0]
t.links.new(col,b.inputs[0]);lp=nd.new('ShaderNodeLightPath');sr=nd.new('ShaderNodeMapRange');sr.inputs['To Min'].default_value=.92 if DAY else 3.1;sr.inputs['To Max'].default_value=1.0;t.links.new(lp.outputs['Is Camera Ray'],sr.inputs['Value']);t.links.new(sr.outputs['Result'],b.inputs[1]);t.links.new(b.outputs[0],o.inputs[0])
if not DAY:  # місяць, світло на робота, світлячки
    d=ray(209,34);p=CAM+d*700;mm=mat('moon','#fff6df',.9,emit='#ffefc9',es=.95,haze=0);t=mm.node_tree;b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED');n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=.10;n.inputs['Detail'].default_value=2;rr=t.nodes.new('ShaderNodeValToRGB');rr.color_ramp.elements[0].position=.40;rr.color_ramp.elements[0].color=lin('#d9c9a4');rr.color_ramp.elements[1].position=.56;rr.color_ramp.elements[1].color=lin('#ffedb8');cc=t.nodes.new('ShaderNodeTexCoord');t.links.new(cc.outputs['Object'],n.inputs['Vector']);t.links.new(n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0],rr.inputs[0]);t.links.new(rr.outputs[0],b.inputs['Emission Color']);obj('moon',ball('moon',unit(700)*13,5),mm,p)
    h=hit(285,115.5);l=bpy.data.lights.new('key','AREA');l.energy=1500;l.size=5;l.color=(1,.84,.66);o_=bpy.data.objects.new('key',l);C.objects.link(o_);o_.location=h+Vector((-7,-9,9));o_.rotation_euler=(h+Vector((0,0,4))-o_.location).to_track_quat('-Z','Y').to_euler()
    FF=mat('ff','#ffe98a',.3,emit='#ffe27a',es=14);fm=ball('ff',.045,2)
    for _ in range(46):
        q=hit(random.uniform(-40,440),random.uniform(128,222))
        if road_dist(q.x,q.y)>.4:obj('ff',fm,FF,q+Vector((0,0,random.uniform(.4,1.6))))
# ---------- камера й рендер ----------
c=bpy.data.cameras.new('cam');co=bpy.data.objects.new('cam',c);C.objects.link(co);S.camera=co;co.location=CAM;co.rotation_euler=(math.radians(90+PITCH),0,0);c.sensor_fit='VERTICAL';c.angle_y=math.radians(FOV);c.clip_end=2000;c.dof.use_dof=arg('dof',0.)>0;c.dof.focus_distance=46;c.dof.aperture_fstop=arg('dof',.6)
S.render.engine='CYCLES';cy=S.cycles;cy.samples=SMP;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.02;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=5;cy.diffuse_bounces=3;cy.glossy_bounces=3;cy.transmission_bounces=2;cy.caustics_reflective=cy.caustics_refractive=False;S.render.threads_mode='AUTO'
S.view_settings.view_transform=arg('vt','Khronos PBR Neutral');S.view_settings.look=arg('look','None');S.view_settings.exposure=arg('ex',-.12 if DAY else .35);S.view_settings.gamma=1
def size(w,h):S.render.resolution_x=int(round(w));S.render.resolution_y=int(round(h));S.render.resolution_percentage=100
S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGB'
_a=next(i for i in range(NS) if RS[i,1]<209)/(NS-1);_b=next(i for i in range(NS) if RS[i,1]<115.5)/(NS-1);CT=lambda t:_a+(_b-_a)*t
def go(o):S.render.filepath=o;bpy.ops.render.render(write_still=True)
import time;T0=time.time()
if MODE in('phone','wide'):
    a=1.9 if MODE=='phone' else 6.
    if arg('car',-1.)>=0:car(CT(arg('car',-1.)))
    size(H0*a*K,H0*K);go(OUT)
if MODE=='car':
    # лише машинка з тінню: земля ловить тінь, решту сховано
    G=('hill','kerb','road','l1','l2');car(CT(0))
    fam=set();q=[CARE]
    while q:x=q.pop();fam.add(x.name);q+=list(x.children)
    for o in C.objects:
        if o.type in('LIGHT','CAMERA') or o.name in fam:continue
        if o.name in G or (o.name[0]=='d' and o.name[1:].split('.')[0].isdigit()):o.is_shadow_catcher=True
        else:o.hide_render=True
    S.render.film_transparent=True;S.render.image_settings.color_mode='RGBA';size(H0*1.9*K,H0*K);FW_=H0*1.9;ox=(FW_-W0)/2;NC=arg('n',30);res=[]
    for i in range(NC):
        t=i/(NC-1);cx,cy_,cw=place(CT(t));bpy.context.view_layer.update();pts=[proj(o.matrix_world@Vector(c_)) for o in C.objects if o.name in fam and o.type=='MESH' for c_ in o.bound_box];x0,x1=min(a[0] for a in pts),max(a[0] for a in pts);y0,y1=min(a[1] for a in pts),max(a[1] for a in pts);m=(x1-x0)
        X0,X1,Y0,Y1=[round(v*K)/K for v in(x0-m*.62+ox,x1+m*.62+ox,y0-m*.16,y1+m*.16)];Y1=min(Y1,H0);S.render.use_border=True;S.render.use_crop_to_border=True;S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=X0/FW_,X1/FW_,1-Y1/H0,1-Y0/H0
        go(f'{OUT}-{i:02d}.png');res.append([round(v,3) for v in(t,cx,cy_,cw,X0-ox,Y0,X1-X0,Y1-Y0)])
    json.dump(res,open(OUT+'-car.json','w'))
if MODE=='wave':
    FW_=H0*1.9;ox=(FW_-W0)/2;X0,Y0,X1,Y1=297,33,339,86;size(FW_*K,H0*K);S.render.use_border=True;S.render.use_crop_to_border=True;S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=(X0+ox)/FW_,(X1+ox)/FW_,1-Y1/H0,1-Y0/H0
    for i in range(12):
        for o in [o for o in bpy.data.objects if o.name.split('.')[0] in RB]:bpy.data.objects.remove(o)
        robot(285,115.5,78,wave=2*pi*i/12);go(f'{OUT}-{i:02d}.png')
json.dump({'signs':SG,'path':[[round(float(q),4) for q in(RS[i,0],RS[i,1],RW[i]/unit(proj((RX[i],RY[i],RZ[i]))[2]))] for i in range(0,NS,5)]},open(OUT.rsplit('.',1)[0]+'.json','w'))
print('ГОТОВО',MODE,V,'дерев',cnt,'секунд',round(time.time()-T0))
