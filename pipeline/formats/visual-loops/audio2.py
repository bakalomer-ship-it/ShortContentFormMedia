import numpy as np
exec(open('../audio.py').read().split("u=t/T; a=2*np.pi*u")[0])
u=t/T; a=2*np.pi*u
# ocean: deep swell pad (D), surf noise breathing with the 4 main waves
x=pad([38,45,50,54,57,62],0.75+0.25*np.cos(a*2),bright=0.4)+pad([43,50,55,59,62,66],0.5-0.5*np.cos(a*2),bright=0.4)*0.7
x=lp_circ(x,800); x/=np.abs(x).max()
surf=bp_noise(900,600,11)*(0.25+0.75*(0.5+0.5*np.sin(2*np.pi*4*u))**2)
hi=bp_noise(5000,2000,12)*(0.5+0.5*np.sin(2*np.pi*4*u+0.6))**3*0.3
sub=np.sin(2*np.pi*q(mtof(26))*t)*(0.6+0.4*np.cos(a*2))
sp_t=np.sort(rng.uniform(0,T,14)); sp=pluck_at(sp_t,[mtof(rng.choice([74,78,81,86])) for _ in sp_t],decay=1.1,gain=0.09)
dry=x*0.6+surf*0.35+hi*0.2+sub*0.3+sp
save('a_ocean.wav',dry*0.6+circ_reverb(dry,4.0,1.6,21)*0.8,dry*0.6+circ_reverb(dry,4.0,1.6,22)*0.8)
# galaxy: vast shimmering pad (F#), slow rising arps
x=pad([42,49,54,58,61,66,70],0.7+0.3*np.cos(a),bright=0.5,det=0.4)
x=lp_circ(x,2200); x/=np.abs(x).max()
beat=60/80; steps=np.arange(0,T,beat/2); sc=[66,70,73,75,78,82,85]
arp=pluck_at(steps,[mtof(sc[(i*3)%7]) for i in range(len(steps))],decay=0.9,parts=((1,1),(2,0.3),(3.01,0.12)),gain=0.13)
sub=np.sin(2*np.pi*q(mtof(30))*t)*0.5
dry=x*0.55+arp+sub*0.3+bp_noise(2500,1200,13)*0.08
save('a_galaxy.wav',dry*0.5+circ_reverb(dry,5.0,1.2,23)*0.9,dry*0.5+circ_reverb(dry,5.0,1.2,24)*0.9)
# aurora: crystalline bells over A-minor drone, waves of tremolo
x=pad([45,52,57,60,64,71],0.6+0.4*np.cos(a*3),bright=0.35)
x=lp_circ(x,1200); x/=np.abs(x).max()
bt=np.arange(0,T,T/36); bells=pluck_at(bt,[mtof([69,72,76,79,81,84,88][(i*5)%7]) for i in range(len(bt))],decay=1.4,gain=0.1)
trem=bp_noise(3000,900,14)*(0.5+0.5*np.sin(2*np.pi*6*u))*0.12
dry=x*0.55+bells+trem+np.sin(2*np.pi*q(mtof(33))*t)*0.25
save('a_aurora.wav',dry*0.5+circ_reverb(dry,4.5,1.4,25)*0.9,dry*0.5+circ_reverb(dry,4.5,1.4,26)*0.9)
print('ok')
