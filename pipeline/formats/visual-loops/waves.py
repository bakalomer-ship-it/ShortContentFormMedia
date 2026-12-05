import numpy as np, moderngl, cv2, sys, subprocess, time
W,H=1080,1920; T=18.0; FPS=30; NF=int(T*FPS); TAU=2*np.pi
V=sys.argv[1]; mode=sys.argv[2]; out=sys.argv[3]; S=float(sys.argv[4]) if len(sys.argv)>4 else 1.5
Q=float(sys.argv[5]) if len(sys.argv)>5 else 1.0   # particle count scale (previews)
rng=np.random.default_rng({'ocean':1,'galaxy':2,'aurora':3}[V])
TR=7; DT={'ocean':0.012,'galaxy':0.045,'aurora':0.04}[V]
def sat(c,s): g=c.mean(-1,keepdims=True); return np.clip(g+(c-g)*s,0,None)

# ---------------- variants: pos(t)->(N,3) world, cols (N,3), cam(t)->eye,target,up,fov
if V=='ocean':
    N=int(260000*Q); Lz=26.0; X=7.0
    x0=rng.uniform(-X,X,N); z0=rng.uniform(0,Lz,N)
    waves=[]  # (kx, kz_int, amp, n_time, phase)
    for kx,kz,a,n,ph in [(0.0,3,0.9,4,0.0),(0.35,5,0.42,6,1.3),(-0.6,7,0.22,9,2.1),(0.9,11,0.1,13,0.7),(-1.3,4,0.2,5,4.0)]:
        waves.append((kx,TAU*kz/Lz,a,TAU*n/T,ph))
    def camz(t): return Lz*t/T*2   # fly 2 periods per loop
    def field(x,z,t):
        y=np.zeros_like(x); dx=np.zeros_like(x); dz=np.zeros_like(x)
        for kx,kz,a,w,ph in waves:
            th=kx*x+kz*z+w*t+ph   # waves travel toward camera
            y+=a*np.sin(th); k=np.hypot(kx,kz)+1e-6
            dx+=a*np.cos(th)*kx/k*0.6; dz+=a*np.cos(th)*kz/k*0.6
        return x+dx,y,z+dz
    def pos(t,cz):
        zr=np.mod(z0-(cz-3.0),Lz)
        x,y,z=field(x0,zr+cz-3.0,t)
        return np.stack([x,y,z],1), zr
    def colors(P,zr):
        h=np.clip((P[:,1]+1.0)/2.0,0,1)[:,None]
        c=np.array([0.05,0.12,0.9])*(1-h)+np.array([0.1,0.95,1.0])*h
        crest=np.clip((P[:,1]-0.75)*2.5,0,1)[:,None]
        c=c*(1-crest)+np.array([1.0,0.55,0.95])*crest
        fade=(np.clip(zr/0.6,0,1)*(1+1.0*np.exp(-np.abs(zr-3.5)/2.5))*np.exp(-np.maximum(zr-11,0)*0.12))[:,None]
        return c*fade
    def cam(t):
        a=TAU*t/T; cz=camz(t)
        eye=np.array([0.9*np.sin(a), 1.9+0.4*np.sin(2*a), cz-1.5])
        ta=np.array([0.5*np.sin(a+0.8), -0.6, cz+5.0])
        up=np.array([0.12*np.sin(a),1,0])
        return eye,ta,up,np.radians(62),cz
    GAIN=0.12; PSTAR=True
elif V=='galaxy':
    N=int(240000*Q)
    r=np.concatenate([rng.gamma(2.0,0.55,int(N*0.85)), rng.normal(0,0.25,N-int(N*0.85))**2*0+np.abs(rng.normal(0,0.3,N-int(N*0.85)))])
    r=np.clip(r,0.02,4.2); arm=rng.integers(0,2,N)
    th0=arm*np.pi + np.log(r+0.3)*2.6 + rng.normal(0,0.35,N)*(0.4+0.5/(r+0.4))
    isdisk=np.arange(N)<int(N*0.85)
    zth=rng.normal(0,0.06,N)*(1+2*(~isdisk))
    def pos(t,cz=0):
        rot=-np.pi*t/T     # 2-armed => half turn loops perfectly
        th=th0+rot
        # bending wave travelling outward: y = A(r) sin(k r - w t + m th)
        A=0.75*np.clip(r/2.2,0,1)**1.4
        y=A*np.sin(2.2*r-TAU*2*t/T+th0*0+np.cos(th)*1.0)+zth
        P=np.stack([r*np.cos(th),y,r*np.sin(th)],1); return P, r
    base=np.where(isdisk[:,None], np.array([0.45,0.55,1.0]), np.array([1.0,0.75,0.4]))
    def colors(P,r):
        rr=np.clip(r/3.6,0,1)[:,None]
        c=np.array([1.0,0.78,0.45])*(1-rr)+np.array([0.35,0.45,1.0])*rr
        pink=(np.sin(r*3.1+arm*1.7)>0.75)[:,None]
        c=np.where(pink, np.array([1.0,0.3,0.7]), c)
        core=np.exp(-r*2.2)[:,None]
        return c*(1+core*2.5)
    def cam(t):
        a=TAU*t/T
        el=1.0-0.78*(0.5-0.5*np.cos(a))**0.7   # top-down -> low angle -> back
        d=8.6-2.6*(0.5-0.5*np.cos(a))
        az=0.4*np.sin(a)+0.6
        eye=d*np.array([np.cos(el)*np.cos(az),np.sin(el),np.cos(el)*np.sin(az)])
        return eye,np.array([0,0,0.]),np.array([0,1.0,0]),np.radians(50),0
    GAIN=0.07; PSTAR=True
else: # aurora
    M=4; N=int(220000*Q)
    rib=rng.integers(0,M,N); s0=rng.random(N); hh=rng.random(N)**1.6
    def centre(s,t,m):
        # each curtain: a wavy line in x-z, waves travel along it
        ph=TAU*(s+t/T*(1+m%2))       # flow along curtain, periodic
        x=(s-0.5)*9.0
        z=4.0+m*2.6+0.9*np.sin(TAU*s*2+TAU*t/T*2+m)+0.45*np.sin(TAU*s*5-TAU*t/T*3+m*2)
        return x,z
    def pos(t,cz=0):
        s=np.mod(s0+t/T*np.where(rib%2==0,1,-1),1.0)
        x,z=centre(s,t,rib)
        hgt=2.0+0.5*np.sin(TAU*s*2+TAU*t/T+rib)
        y=0.3+hh*hgt*(1.4+0.2*rib)+0.25*np.sin(TAU*s*4-TAU*2*t/T+rib)
        x=x+0.12*np.sin(TAU*hh*2+TAU*t/T*3)
        edge=np.sin(np.pi*s)**0.6
        return np.stack([x,y,z],1), np.stack([hh,edge],1)
    def colors(P,aux):
        h=aux[:,0:1]; e=aux[:,1:2]
        g=np.array([0.1,1.0,0.45]); v=np.array([0.55,0.25,1.0]); p=np.array([1.0,0.2,0.55])
        c=np.where(h<0.5, g*(1-h*2)+v*(h*2), v*(2-h*2)+p*(h*2-1))
        bright=(1-h)**1.5*1.6+0.25
        return c*bright*e*np.where(rib[:,None]%2==0,1.0,0.8)
    def cam(t):
        a=TAU*t/T
        eye=np.array([2.2*np.sin(a), 0.1+0.2*np.sin(2*a), -3.6+1.4*np.sin(a+1)])
        ta=np.array([0.7*np.sin(a+1.2), 1.1+0.3*np.cos(a), 6.5])
        return eye,ta,np.array([0.15*np.sin(a),1,0]),np.radians(66),0
    GAIN=0.075; PSTAR=True

# stars (static, far)
NS=6000; sd=rng.normal(size=(NS,3)); sd/=np.linalg.norm(sd,axis=1,keepdims=True)
starsP=(sd*60).astype(np.float32); starsC=(rng.uniform(0.3,1,NS)[:,None]**3*np.array([0.8,0.85,1.0])*0.9).astype(np.float32)

VS="""#version 330
uniform mat4 mvp; in vec3 pos; in vec4 col; out vec4 vc;
void main(){ gl_Position=mvp*vec4(pos,1); gl_PointSize=1.8; vc=col; }"""
FS="#version 330\nin vec4 vc; out vec4 fc; void main(){ fc=vec4(vc.rgb*vc.a,1);}"
ctx=moderngl.create_standalone_context(backend='egl')
w,h=int(W*S),int(H*S)
fbo=ctx.framebuffer(color_attachments=[ctx.texture((w,h),4,dtype='f4')])
prog=ctx.program(vertex_shader=VS,fragment_shader=FS)
ctx.enable(moderngl.BLEND|moderngl.PROGRAM_POINT_SIZE); ctx.blend_func=(moderngl.ONE,moderngl.ONE)
NL=N*(TR-1)*2
vb=ctx.buffer(reserve=NL*12); cb=ctx.buffer(reserve=NL*16)
vao=ctx.vertex_array(prog,[(vb,'3f','pos'),(cb,'4f','col')])
sv=ctx.buffer(starsP.tobytes()); sc=ctx.buffer(np.concatenate([starsC,np.ones((NS,1),np.float32)],1).tobytes())
svao=ctx.vertex_array(prog,[(sv,'3f','pos'),(sc,'4f','col')])
def look(eye,ta,up,fov,asp):
    f=ta-eye; f=f/np.linalg.norm(f); s=np.cross(f,up); s/=np.linalg.norm(s); u=np.cross(s,f)
    M=np.eye(4); M[0,:3]=s; M[1,:3]=u; M[2,:3]=-f; M[:3,3]=-M[:3,:3]@eye
    n,fa=0.05,200; tt=1/np.tan(fov/2)
    P=np.zeros((4,4)); P[0,0]=tt/asp; P[1,1]=tt; P[2,2]=(fa+n)/(n-fa); P[2,3]=2*fa*n/(n-fa); P[3,2]=-1
    return P@M
frames=range(NF) if mode=='full' else [int(x) for x in mode.split(',')]
if mode=='full':
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','15','-preset','slow','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
yy=np.linspace(-1,1,H)[:,None,None]; xx=np.linspace(-1,1,W)[None,:,None]
for f in frames:
    t0=time.time(); t=f/FPS
    eye,ta,up,fov,cz=cam(t)
    Ps=[];
    for k in range(TR):
        P,aux=pos(t-k*DT,cz) ; Ps.append(P.astype(np.float32))
        if k==0: C=colors(P,aux)
    Ps=np.stack(Ps)                   # TR,N,3
    tail=((1-np.arange(TR)/TR)**1.2)[:,None]
    al=np.broadcast_to(tail*GAIN,(TR,N)).astype(np.float32)
    # drop segments that jump (wrap)
    jump=(np.linalg.norm(Ps[1:]-Ps[:-1],axis=2)>1.0)
    colv=np.concatenate([np.broadcast_to(C.astype(np.float32),(TR,N,3)),al[...,None]],2)
    A2=np.stack([colv[:-1],colv[1:]],2); A2[jump]=0
    vb.write(np.stack([Ps[:-1],Ps[1:]],2).tobytes()); cb.write(A2.astype(np.float32).tobytes())
    mvp=look(eye,ta,up,fov,w/h)
    fbo.use(); fbo.viewport=(0,0,w,h); fbo.clear(0,0,0,1)
    if PSTAR:
        M2=mvp.copy(); 
        prog['mvp'].write(look(np.zeros(3),ta-eye,up,fov,w/h).T.astype('f4').tobytes()); svao.render(moderngl.POINTS)
    prog['mvp'].write(mvp.T.astype('f4').tobytes()); vao.render(moderngl.LINES)
    img=np.frombuffer(fbo.color_attachments[0].read(),np.float32).reshape(h,w,4)[::-1,:,:3]
    img=cv2.resize(img,(W,H),interpolation=cv2.INTER_AREA)
    b=np.zeros_like(img)
    for lv,wt in [(4,0.55),(8,0.5),(16,0.45),(32,0.45)]:
        d=cv2.resize(img,(W//lv,H//lv),interpolation=cv2.INTER_AREA); d=cv2.GaussianBlur(d,(0,0),2.0)
        b+=wt*cv2.resize(d,(W,H),interpolation=cv2.INTER_LINEAR)
    img=img+b*0.75
    img=img+np.array([0.006,0.003,0.016])*(1.1-0.6*(xx**2+yy**2))
    img=np.nan_to_num(np.maximum(img,0)); x=img**1.1; x=(x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14); x=np.clip(x,0,1)**(1/2.2)
    o=(x*255).astype(np.uint8)
    if mode=='full': ff.stdin.write(np.ascontiguousarray(o).tobytes())
    else: cv2.imwrite(f'{out}_{f:04d}.jpg',cv2.cvtColor(o,cv2.COLOR_RGB2BGR))
    print(f,round(time.time()-t0,2),flush=True)
if mode=='full': ff.stdin.close(); ff.wait()
