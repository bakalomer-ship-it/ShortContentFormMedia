"""Actually Happened — synthesized SFX + original music bed + VO mix.
usage: python3 audio.py <tl.json> <vo_dir> <sfx.json> <out.wav>"""
import json, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 48000
tl = json.load(open(sys.argv[1])); VO = sys.argv[2]; SFX = json.load(open(sys.argv[3])); OUT = sys.argv[4]
N = int((tl['total'] + 0.2) * SR); rng = np.random.default_rng(3)
def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=0.1):
    e = np.ones(n); na = max(1, int(a * SR)); nr = min(n, max(1, int(r * SR)))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr) ** 2; return e
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))

def shot1():
    d = 0.09; n = noise(d); x = bp(n, 200, 4000) * np.exp(-t_(d) * 45) * 1.2
    x += np.sin(2 * np.pi * 70 * t_(d)) * np.exp(-t_(d) * 30) * 0.9
    return np.tanh(x * 2)
def burst(dur, rate=14):
    out = np.zeros(int((dur + 0.2) * SR)); s = shot1()
    for k in range(int(dur * rate)):
        i = int(k / rate * SR); out[i:i + len(s)] += s * (0.8 + 0.2 * rng.random())
    return out * 0.7
def boom(d=0.6, f=55):
    x = lp(noise(d), 600) * np.exp(-t_(d) * 7) * 1.5 + np.sin(2 * np.pi * f * t_(d) * (1 - t_(d) * 0.4)) * np.exp(-t_(d) * 6)
    return np.tanh(x)
def click(): d = 0.05; return hp(noise(d), 2000) * np.exp(-t_(d) * 120) * 0.9
def clunk(): d = 0.35; return np.tanh((bp(noise(d), 150, 900) * 2 + np.sin(2 * np.pi * 110 * t_(d))) * np.exp(-t_(d) * 14))
def trombone():
    out = []
    for f, d in [(233, .28), (220, .28), (207, .28), (196, .9)]:
        tt = t_(d); vib = 1 + (0.012 * np.sin(2 * np.pi * 6 * tt) if d > .5 else 0); ph = 2 * np.pi * np.cumsum(f * vib) / SR
        x = sum(np.sin(ph * h) / h ** 0.8 for h in range(1, 9)); out.append(lp(x, 1800) * env(len(tt), .02, .08) * 0.25)
    return np.concatenate(out)
def peck(): d = 0.06; return bp(noise(d), 1500, 5000) * np.exp(-t_(d) * 80) * 0.6
def engine(d, f0=38, f1=38, rough=0.3):
    tt = t_(d); f = np.linspace(f0, f1, len(tt)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.4 + np.sin(ph * 2) * 0.3 + lp(noise(d), 300) * rough
    return lp(x, 900) * env(len(tt), 0.2, 0.4) * 0.5
def whoosh(d=0.35, a=400, b=3000):
    tt = t_(d); x = noise(d); y = np.zeros_like(x)
    for i, (lo) in enumerate(np.linspace(a, b, 6)):
        seg = slice(int(i * len(x) / 6), int((i + 1) * len(x) / 6)); y[seg] = bp(x, lo, lo * 1.8)[seg]
    return y * np.sin(np.pi * tt / d) ** 2 * 0.5
def stamp(): return np.tanh(boom(0.4, 80) * 1.3) * 0.9 + click()[:int(0.05 * SR)].sum() * 0
def sting():
    d = 1.6; tt = t_(d); x = np.zeros_like(tt)
    for f in [196, 247, 294, 392]: x += np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(4 * np.pi * f * tt)
    return lp(x, 2500) * env(len(tt), 0.01, 1.0) * 0.16 + np.pad(boom(0.8, 45), (0, len(tt) - int(0.8 * SR))) * 0.6
def burp():
    d = 0.55; tt = t_(d); f = 90 + 30 * np.sin(2 * np.pi * 7 * tt); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * (0.6 + 0.4 * lp(noise(d), 40) * 4); return lp(x, 700) * env(len(tt), 0.02, 0.15) * 0.6
def scatter():
    out = np.zeros(int(1.4 * SR))
    for k in range(40):
        i = int(rng.random() * 1.2 * SR); s = peck() * 0.8; out[i:i + len(s)] += s
    return out + whoosh(0.6, 300, 2500)[:len(out)] * 1.0 if False else out + np.pad(whoosh(0.6, 300, 2500), (0, len(out) - int(0.6 * SR)))

def oink():
    d = 0.32; tt = t_(d); f = 140 + 60 * np.sin(2 * np.pi * 3 * tt); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.5 + lp(noise(d), 900) * 1.2; return np.tanh(bp(x, 200, 1600) * 2) * env(len(tt), 0.02, 0.1) * 0.5
def oinks(): return np.concatenate([oink(), np.zeros(int(0.06 * SR)), oink() * 0.8])
def rifle(): x = shot1() * 1.3; return np.concatenate([x, lp(noise(0.5), 500) * np.exp(-t_(0.5) * 6) * 0.4])
def cannon(): return boom(1.1, 40) * 1.1
def drums(d=2.2):
    out = np.zeros(int((d + 0.2) * SR)); s = hp(noise(0.07), 1500) * np.exp(-t_(0.07) * 45) * 0.5
    for k in range(int(d / 0.18)): i = int(k * 0.18 * SR); out[i:i + len(s)] += s * (1.0 if k % 4 == 0 else 0.55)
    return out
def coin(): return np.concatenate([np.sin(2 * np.pi * 2400 * t_(0.25)) * np.exp(-t_(0.25) * 12) * 0.3, np.zeros(1)])
def harp():
    out = np.zeros(int(1.6 * SR))
    for k, m in enumerate([72, 76, 79, 84, 88]):
        f = 440 * 2 ** ((m - 69) / 12); x = np.sin(2 * np.pi * f * t_(1.0)) * np.exp(-t_(1.0) * 3.5) * 0.18; i = int(k * 0.09 * SR); out[i:i + len(x)] += x
    return out
def growl():
    d = 0.9; tt = t_(d); f = 85 + 25 * np.sin(2 * np.pi * 1.3 * tt) + 8 * lp(noise(d), 30) * 20; ph = 2 * np.pi * np.cumsum(f) / SR
    x = (2 * ((ph / (2 * np.pi)) % 1) - 1) * (0.7 + 0.6 * lp(np.abs(noise(d)), 60) * 3) + lp(noise(d), 600) * 0.8
    return np.tanh(bp(x, 70, 1400) * 2.5) * env(len(tt), 0.06, 0.25) * 0.6
def clink(): d = 0.4; tt = t_(d); return (np.sin(2 * np.pi * 3150 * tt) + 0.7 * np.sin(2 * np.pi * 4380 * tt)) * np.exp(-tt * 14) * 0.22
def scratch():
    d = 0.45; tt = t_(d); f = 1800 * np.exp(-tt * 6) + 200; ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sign(np.sin(ph)) * 0.3 + bp(noise(d), 800, 4000) * 0.8) * np.exp(-tt * 4) * 0.5
def pwhistle(d=0.7):  # police whistle: ~2.9 kHz tone with a fast pea-trill
    tt = t_(d); f = 2900 + 120 * np.sign(np.sin(2 * np.pi * 28 * tt)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.3 * np.sin(2 * ph)) * (0.75 + 0.25 * np.sin(2 * np.pi * 28 * tt)) + bp(noise(d), 2500, 4500) * 0.15
    return x * env(len(tt), 0.01, 0.12) * 0.32
def chuff(d=1.4):  # steam train pulling away: accelerating chuffs + whistle toot
    tt = t_(d); out = np.zeros(len(tt)); t0 = 0.0; gap = 0.32
    while t0 < d - 0.15: n = int(0.14 * SR); i = int(t0 * SR); seg = bp(noise(0.14), 300, 2400) * np.exp(-t_(0.14) * 22); out[i:i + n] += seg[:len(out[i:i + n])] * 0.8; t0 += gap; gap = max(0.14, gap * 0.85)
    toot = np.sin(2 * np.pi * 620 * t_(0.5)) + 0.6 * np.sin(2 * np.pi * 780 * t_(0.5)); out[:len(toot)] += toot * env(len(toot), 0.03, 0.15) * 0.18
    return out
def ahooga():  # old car horn: two pitch-swept honks
    out = []
    for f0, f1, d in [(220, 300, 0.22), (300, 200, 0.32)]:
        tt = t_(d); f = np.linspace(f0, f1, len(tt)); ph = 2 * np.pi * np.cumsum(f) / SR
        out.append(np.tanh(3 * (np.sign(np.sin(ph)) * 0.6 + np.sin(2 * ph) * 0.3)) * env(len(tt), 0.01, 0.05) * 0.3)
    return np.concatenate(out)
def crowd(d=1.6):  # cheering crowd: band-passed noise swell + random whoops
    tt = t_(d); x = bp(noise(d), 300, 3000) * np.sin(np.pi * tt / d) ** 0.6 * 0.5
    r = np.random.default_rng(5)
    for k in range(6):
        t0 = r.uniform(0.1, d - 0.4); n = int(0.25 * SR); i = int(t0 * SR); f = np.linspace(r.uniform(500, 800), r.uniform(900, 1300), n)
        x[i:i + n] += np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.02, 0.08) * 0.08
    return x
def snore(d=1.6):  # inhale rasp + whistle exhale
    a = int(d * 0.55 * SR); tt = t_(d * 0.55); inh = bp(noise(d * 0.55), 80, 400) * (1 + np.sin(2 * np.pi * 32 * tt)) * np.sin(np.pi * tt / (d * 0.55)) * 0.6
    t2 = t_(d * 0.45); exh = np.sin(2 * np.pi * np.cumsum(np.linspace(900, 600, len(t2))) / SR) * np.sin(np.pi * t2 / (d * 0.45)) * 0.12
    return np.concatenate([inh, exh])
def pistol(): return np.tanh(shot1() * 1.6) * 0.9
def ping():  # phone notification: two soft sine blips
    a = np.sin(2 * np.pi * 1320 * t_(0.12)) * env(int(0.12 * SR), 0.004, 0.08); b = np.sin(2 * np.pi * 1760 * t_(0.18)) * env(int(0.18 * SR), 0.004, 0.12)
    return np.concatenate([a, np.zeros(int(0.04 * SR)), b]) * 0.3
def shutter(): d = 0.12; x = hp(noise(d), 1500) * np.exp(-t_(d) * 60); return np.concatenate([x, np.zeros(int(0.05 * SR)), x * 0.7]) * 0.7
def slide(d=0.6):  # sliding wooden door
    tt = t_(d); return bp(noise(d), 200, 1400) * np.sin(np.pi * tt / d) * (0.8 + 0.2 * np.sin(2 * np.pi * 40 * tt)) * 0.45
def shower(d=1.4):  # running water
    tt = t_(d); return bp(noise(d), 1500, 7000) * np.minimum(1, tt / 0.1) * np.minimum(1, (d - tt) / 0.3) * 0.28
def splat():  # wet meat slap: low thud + squelchy band noise
    d = 0.28; tt = t_(d); return np.tanh((np.sin(2 * np.pi * 90 * tt * (1 - tt)) * 1.2 + bp(noise(d), 300, 2500) * 1.4) * np.exp(-tt * 22)) * 0.8
def splats(n=5, d=1.4):
    out = np.zeros(int(d * SR)); r = np.random.default_rng(11)
    for k in range(n): x = splat() * r.uniform(0.5, 1.0); i = int(r.uniform(0, d - 0.3) * SR); out[i:i + len(x)] += x
    return out
def caw():  # vulture screech/hiss: harsh falling buzz
    d = 0.6; tt = t_(d); f = np.linspace(900, 500, len(tt)); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + bp(noise(d), 1200, 4000)
    return bp(x, 400, 3500) * env(len(tt), 0.02, 0.2) * 0.45
def retch():  # cartoon gag/throw-up: gurgling low buzz with rising-falling pitch
    d = 0.7; tt = t_(d); f = 120 + 90 * np.sin(np.pi * tt / d); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + 0.6 * np.sin(2 * np.pi * 23 * tt)) + bp(noise(d), 200, 900) * 0.8
    return np.tanh(x * 1.5) * env(len(tt), 0.03, 0.15) * 0.45
BANK = {
    'splat': splat, 'splats': splats, 'caw': caw, 'retch': retch,
    'ping': ping, 'shutter': shutter, 'slide': slide, 'shower': shower,
    'ahooga': ahooga, 'crowd': crowd, 'snore': snore, 'pistol': pistol,
    'pwhistle': pwhistle, 'chuff': chuff,
    'scratch': scratch,
    'growl': growl, 'clink': clink,
    'oink': oinks, 'rifle': rifle, 'cannon': cannon, 'drums': drums, 'coin': coin, 'harp': harp,
    'mg_burst_long': lambda: burst(2.0, 15), 'mg_burst': lambda: burst(0.8, 15), 'sad_trombone': trombone, 'peck': peck,
    'crate_slam': lambda: boom(0.7, 50) + np.pad(whoosh(0.3, 1500, 300), (0, int(0.4 * SR))) * 0 , 'truck_arrive': lambda: engine(1.9, 45, 30),
    'ammo_thud': lambda: boom(0.4, 70) * 0.8, 'mg_click': lambda: np.concatenate([burst(0.25, 15), click()]), 'jam_clunk': clunk,
    'truck_chase': lambda: engine(9.5, 48, 52, 0.6), 'scatter': scatter, 'stamp': stamp, 'truck_leave': lambda: engine(2.5, 35, 55),
    'hero_sting': sting, 'burp': burp,
}
sfx = np.zeros(N)
def add(buf, x, t, g=1.0):
    i = int(t * SR)
    if i < 0: x = x[-i:]; i = 0
    if i >= len(buf): return
    j = min(len(buf), i + len(x)); buf[i:j] += x[:j - i] * g
for e in SFX: add(sfx, BANK[e['name']](), e['t'], e['gain'])
# whooshes on line changes after the first (cuts)
for l in tl['lines'][1:]: add(sfx, whoosh(0.3), l['t0'] - 0.2, 0.35)

# --- original music bed: bouncy comic march, 132 bpm, C major-ish with a cheeky minor turn
MU = tl.get('music', {}); bpm = MU.get('bpm', 132); TR = MU.get('transpose', 0); beat = 60 / bpm; mus = np.zeros(N)
prog = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [57, 60, 64]), (43, [55, 59, 62])]
def note(midi, d, kind):
    f = 440 * 2 ** ((midi + TR - 69) / 12); tt = t_(d)
    if kind == 'bass': x = np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(4 * np.pi * f * tt); return x * np.exp(-tt * 5) * 0.45
    if kind == 'pluck': x = sum(np.sin(2 * np.pi * f * h * tt) / h ** 1.5 for h in range(1, 6)); return x * np.exp(-tt * 14) * 0.18
    if kind == 'whistle': return np.sin(2 * np.pi * f * tt + 0.3 * np.sin(2 * np.pi * 5.5 * tt)) * env(len(tt), 0.02, 0.06) * 0.09
melody = [72, None, 74, 76, 79, None, 76, 74, 72, 74, 76, None, 71, None, 67, None, 69, 71, 72, 74, 76, 74, 72, 71, 72, None, 67, None, 72, None, None, None]
nb = int(tl['total'] / beat) + 2
for b in range(nb):
    t = b * beat; bar = b // 4; root, ch = prog[bar % 4]
    add(mus, note(root if b % 2 == 0 else root + 7, beat * 0.9, 'bass'), t)
    for k, m in enumerate(ch): add(mus, note(m, beat * 0.5, 'pluck'), t + beat * 0.5 + k * 0.012)
    sn = hp(noise(0.08), 1800) * np.exp(-t_(0.08) * 50) * (0.22 if b % 2 else 0.08); add(mus, sn, t)
    kick = np.sin(2 * np.pi * 55 * t_(0.12) * (1 - t_(0.12) * 3)) * np.exp(-t_(0.12) * 25) * (0.5 if b % 2 == 0 else 0); add(mus, kick, t)
    for h in range(2):
        mi = melody[(b * 2 + h) % len(melody)]
        if mi and bar % 8 >= 2: add(mus, note(mi, beat * 0.45, 'whistle'), t + h * beat / 2)
# explanation section feels different: duck melody? keep simple. fade in/out
if MU.get('mute_from_line') is not None:
    _m0 = int(tl['lines'][MU['mute_from_line']]['t0'] * SR); _r = int(0.06 * SR); mus[_m0:_m0 + _r] *= np.linspace(1, 0, len(mus[_m0:_m0 + _r])); mus[_m0 + _r:] = 0
fi = int(0.05 * SR); mus[:fi] *= np.linspace(0, 1, fi); fo = int(0.8 * SR); mus[N - fo:] *= np.linspace(1, 0, fo)

# --- voice
vo = np.zeros(N); meta = json.load(open(f'{VO}/meta.json'))
for i, l in enumerate(tl['lines']):
    x, sr = sf.read(f'{VO}/l{i}.wav'); assert sr == SR; add(vo, x, l['t0'])
vo = np.tanh(vo * 1.6) / 1.2
# duck music under voice
envv = np.abs(vo); k = int(0.08 * SR); sm = np.convolve(envv, np.ones(k) / k, 'same'); duck = 1 - 0.55 * np.clip(sm / 0.05, 0, 1)
_M = tl.get('music', {}); rest = mus * duck * _M.get('mus_gain', 0.36) + sfx * _M.get('sfx_gain', 0.34)
import os as _os; sys.path.insert(0, _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', 'common'))
from kit import duck as _duck, mix_report as _mr
rest = _duck(rest.astype(np.float32), vo.astype(np.float32), depth_db=6)  # extra sidechain ducking on top of the music duck (SFX too)
mix = vo * 1.0 + rest
_sc = 0.95 / (np.max(np.abs(mix)) + 1e-9); print('mix', _mr(OUT, (vo * _sc).astype(np.float32), (rest * _sc).astype(np.float32), ' '.join(l['text'] for l in tl['lines'])))
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.95
sf.write(OUT, np.stack([mix, mix], 1), SR)
print('ok', OUT, round(len(mix) / SR, 2))
