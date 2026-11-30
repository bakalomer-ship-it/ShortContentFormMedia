import numpy as np, wave
SR=48000; T=18.0; n=int(SR*T); t=np.arange(n)/SR
rng=np.random.default_rng(3)
def q(f): return np.round(f*T)/T   # periodic frequency
def mtof(m): return 440*2**((m-69)/12)
def circ_reverb(x, dur=3.5, decay=2.2, seed=1):
    r=np.random.default_rng(seed); L=int(SR*dur)
    ir=r.standard_normal(L)*np.exp(-np.arange(L)/SR*decay); ir/=np.sqrt((ir**2).sum())
    irp=np.zeros(n); irp[:L]=ir
    return np.real(np.fft.ifft(np.fft.fft(x)*np.fft.fft(irp)))
def lp_circ(x, fc):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(n,1/SR); X*=1/(1+(f/fc)**4); return np.fft.irfft(X,n)
def bp_noise(fc,bw,seed):
    r=np.random.default_rng(seed); X=np.fft.rfft(r.standard_normal(n)); f=np.fft.rfftfreq(n,1/SR)
    X*=np.exp(-0.5*((f-fc)/bw)**2); y=np.fft.irfft(X,n); return y/np.abs(y).max()
def pad(notes, env, det=0.25, harm=6, bright=0.5):
    out=np.zeros(n)
    for m in notes:
        f0=mtof(m)
        for dd in (-det,0,det):
            for h in range(1,harm+1):
                f=q(f0*h*2**(dd/1200*10)); ph=rng.uniform(0,2*np.pi)
                out+=np.sin(2*np.pi*f*t+ph)*(bright**(h-1))/h
    return out*env
def pluck_at(times, freqs, decay=0.6, parts=((1,1),(2.0,0.35),(2.76,0.2),(5.4,0.06)), gain=1.0):
    out=np.zeros(n); L=int(SR*decay*5); tt=np.arange(L)/SR
    for tm,f in zip(times,freqs):
        s=sum(a*np.sin(2*np.pi*f*k*tt)*np.exp(-tt/(decay/(1+0.7*(k-1)))) for k,a in parts)
        s*=np.minimum(1,tt/0.003)
        i0=int(tm*SR)%n; idx=(i0+np.arange(L))%n
        np.add.at(out,idx,s*gain)
    return out
def save(name,L,R):
    m=max(np.abs(L).max(),np.abs(R).max()); L=L/m*0.89; R=R/m*0.89
    d=(np.stack([L,R],1)*32767).astype('<i2')
    with wave.open(name,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
u=t/T; a=2*np.pi*u
# --- fractal: dark cinematic drone, swell at the dive (t=9s)
e1=0.5+0.5*np.cos(a); e2=1-e1
x=pad([38,45,50,53,57,64],e1*0.8+0.2,bright=0.45)+pad([34,41,46,50,57,62],e2*0.8+0.2,bright=0.45)
x=lp_circ(x,900)
sub=np.sin(2*np.pi*q(mtof(26))*t)*0.9
air=bp_noise(1800,700,5)*(0.15+0.85*e2**2)*0.5
sp_t=np.sort(rng.uniform(0,T,26)); sp_f=[mtof(rng.choice([74,76,81,86,88,93])) for _ in sp_t]
sparkle=pluck_at(sp_t,sp_f,decay=0.9,gain=0.12)
dry=x/np.abs(x).max()*0.7+sub*0.35+air*0.25+sparkle
L=dry*0.55+circ_reverb(dry,4.5,1.5,1)*0.9; R=dry*0.55+circ_reverb(dry,4.5,1.5,2)*0.9
save('a_fractal.wav',L,R)
# --- particles: airy neon pad + gentle 100bpm arpeggio
x=pad([52,59,63,66,71],0.7+0.3*np.cos(a*2),bright=0.35)+pad([49,56,61,64,68],0.6+0.4*np.cos(a*2+np.pi),bright=0.35)
x=lp_circ(x,1600)
beat=60/100; steps=np.arange(0,T,beat/2)
scale=[64,66,68,71,73,76,78,80,83]
pat=[0,2,4,6,4,2,5,3]
arp=pluck_at(steps,[mtof(scale[pat[i%8]]+ (0 if (i//16)%2==0 else -3)) for i in range(len(steps))],decay=0.35,parts=((1,1),(2,0.25),(3,0.1)),gain=0.22)
kick=pluck_at(np.arange(0,T,beat*2),[q(48)]*int(T/(beat*2)+1),decay=0.25,parts=((1,1),),gain=0.5)
air=bp_noise(3500,1500,9)*0.12
dry=x/np.abs(x).max()*0.55+arp+kick*0.5+air
L=dry*0.6+circ_reverb(dry,3.5,1.8,3)*0.8; R=dry*0.6+circ_reverb(dry,3.5,1.8,4)*0.8
save('a_particles.wav',L,R)
# --- pendulums: each ball rings a bell at its swing peak (synced to the physics)
N=16; K=14
pent=[0,2,4,7,9]; notes=[60+12*(i//5)+pent[i%5] for i in range(N)]
times=[];freqs=[];pans=[]
for i in range(N):
    per=T/(K+i)
    for k in range(K+i): times.append(k*per); freqs.append(mtof(notes[i])); pans.append(i/(N-1))
times=np.array(times); freqs=np.array(freqs); pans=np.array(pans)

# pan: separate passes
Lc=np.zeros(n); Rc=np.zeros(n)
for side in (0,1):
    g=(1-pans) if side==0 else pans
    tmp=np.zeros(n)
    for gi in np.unique(np.round(g,3)):
        sel=np.isclose(np.round(g,3),gi)
        tmp+=pluck_at(times[sel],freqs[sel],decay=0.42,gain=0.12*np.sqrt(gi))
    if side==0: Lc=tmp
    else: Rc=tmp
padp=lp_circ(pad([48,55,60,64],0.6+0.4*np.cos(a),bright=0.3),700)
padp=padp/np.abs(padp).max()*0.35
L=Lc+padp; R=Rc+padp
L=L*0.8+circ_reverb(L,2.5,2.4,5)*0.4; R=R*0.8+circ_reverb(R,2.5,2.4,6)*0.4
save('a_pend.wav',L,R)
print('ok')
