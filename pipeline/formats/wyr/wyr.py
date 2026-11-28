"""Would You Rather: python wyr.py spec.json out.mp4 [still_seconds...]
spec: {"hook": "3 IMPOSSIBLE CHOICES", "questions": [{"a": "...", "ae": "🦖", "b": "...", "be": "🐙"}, ...]}"""
import json, math, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'common'))
import numpy as np
from PIL import Image, ImageDraw
from kit import *
S = json.load(open(sys.argv[1])); OUT = sys.argv[2]; STILLS = [float(x) for x in sys.argv[3:]]
os.makedirs('vo_wyr', exist_ok=True)
RED, BLUE = (229, 72, 77), (62, 99, 221)
V = dict(voice="am_puck", speed=1.08, pitch=1.02)
# --- voice + timeline
segs = []; t = 0.0
d = tts(S.get("hook_vo", "Two seconds. Pick one. Go!"), 'vo_wyr/hook.wav', **V); segs.append(dict(k='hook', t0=t, t1=t + d + .1, wav='vo_wyr/hook.wav')); t = segs[-1]['t1']
for i, q in enumerate(S['questions']):
    da = tts(f"Would you rather {q['a']}", f'vo_wyr/a{i}.wav', **V)
    db = tts(f"or {q['b']}?", f'vo_wyr/b{i}.wav', **V)
    segs.append(dict(k='a', q=i, t0=t, t1=t + da + .15, wav=f'vo_wyr/a{i}.wav')); t = segs[-1]['t1']
    segs.append(dict(k='b', q=i, t0=t, t1=t + db + .1, wav=f'vo_wyr/b{i}.wav')); t = segs[-1]['t1']
    segs.append(dict(k='cd', q=i, t0=t, t1=t + 2.4)); t = segs[-1]['t1']
d = tts(S.get("outro_vo", "Comment your answers. A or B, for each one."), 'vo_wyr/out.wav', **V)
segs.append(dict(k='out', t0=t, t1=t + d + 1.2, wav='vo_wyr/out.wav')); TOTAL = segs[-1]['t1']
NF = int(math.ceil(TOTAL * FPS)); print("total", round(TOTAL, 1))
audio = np.zeros(int((TOTAL + 1) * SR), np.float32)
mix_place(audio, tone(55, .6, .5, 5), 0); mix_place(audio, tone(110, .6, .25, 7), 0)  # bass hit
import soundfile as sf
for s in segs:
    if 'wav' in s: mix_place(audio, sf.read(s['wav'])[0].astype(np.float32) * 0.95, s['t0'])
    if s['k'] == 'cd':
        for j in range(3): mix_place(audio, tone(880 if j < 2 else 1320, .25, .18, 10), s['t0'] + j * .7)
    if s['k'] == 'a': mix_place(audio, tone(220, .3, .12, 14), s['t0'])

def seg_at(tt):
    for s in segs:
        if s['t0'] <= tt < s['t1']: return s
    return segs[-1]

def half(img, q, side, y0, active, pulse):
    col = RED if side == 'a' else BLUE
    if not active: col = tuple(int(c * .45) for c in col)
    d = ImageDraw.Draw(img); d.rectangle([0, y0, W, y0 + H // 2], fill=col)
    e = emoji(q[side + 'e'], int(300 * (1 + .06 * pulse)))
    img.paste(e, (W // 2 - e.width // 2, y0 + 150 - e.height // 2 + 140), e)
    text_block(d, W // 2, y0 + 650, q[side].upper(), 86, fill="white" if active else (200, 200, 200), stroke=4, sfill=(0, 0, 0))

def frame(i):
    tt = i / FPS; s = seg_at(tt); lt = tt - s['t0']
    img = Image.new("RGB", (W, H), (18, 18, 24)); d = ImageDraw.Draw(img)
    if s['k'] == 'hook':
        # explosive open: Q1 already on screen, both sides lit, shaking banner + flash at t=0
        q = S['questions'][0]; half(img, q, 'a', 0, True, 1); half(img, q, 'b', H // 2, True, 1)
        d = ImageDraw.Draw(img); sh = int(14 * math.sin(lt * 60) * max(0, 1 - lt * 2))
        d.rectangle([0, H // 2 - 150 + sh, W, H // 2 + 150 + sh], fill=(255, 214, 10))
        text_block(d, W // 2, H // 2 + sh, S.get('hook', 'YOU GET 2 SECONDS'), 100, fill=(18, 18, 24))
        if lt < .12: img = Image.blend(img, Image.new("RGB", (W, H), "white"), .6 * (1 - lt / .12))
        return img
    if s['k'] == 'out':
        text_block(d, W // 2, H // 2 - 200, "YOUR ANSWERS?", 110, fill=(255, 214, 10), stroke=6)
        n = len(S['questions']); text_block(d, W // 2, H // 2 + 20, "COMMENT LIKE: " + " ".join("A" if j % 2 == 0 else "B" for j in range(n)), 64, stroke=4)
        e = emoji("👇", int(200 + 20 * math.sin(lt * 8))); img.paste(e, (W // 2 - e.width // 2, H // 2 + 200), e); return img
    q = S['questions'][s['q']]; pulse = math.sin(lt * 10) * .5 + .5
    act_a = s['k'] in ('a', 'cd'); act_b = s['k'] in ('b', 'cd')
    half(img, q, 'a', 0, act_a, pulse if s['k'] == 'a' else 0)
    half(img, q, 'b', H // 2, act_b, pulse if s['k'] == 'b' else 0)
    d = ImageDraw.Draw(img); r = 95
    d.ellipse([W // 2 - r, H // 2 - r, W // 2 + r, H // 2 + r], fill="white", outline=(18, 18, 24), width=10)
    if s['k'] == 'cd':
        n = 3 - int(lt / .7); n = max(n, 1) if lt < 2.1 else 0
        d.text((W // 2, H // 2), str(n) if n else "?", font=font(110), fill=(18, 18, 24), anchor="mm")
        prog = min(1, lt / 2.1); d.rectangle([0, H // 2 - 8, int(W * prog), H // 2 + 8], fill=(255, 214, 10))
        d.ellipse([W // 2 - r, H // 2 - r, W // 2 + r, H // 2 + r], fill="white", outline=(18, 18, 24), width=10)
        d.text((W // 2, H // 2), str(n) if n else "?", font=font(110), fill=(18, 18, 24), anchor="mm")
    else:
        d.text((W // 2, H // 2), "OR", font=font(80), fill=(18, 18, 24), anchor="mm")
    d.rounded_rectangle([40, 40, 220, 120], 30, fill=(0, 0, 0)); d.text((130, 80), f"{s['q']+1}/{len(S['questions'])}", font=font(50), fill="white", anchor="mm")
    return img
for st in STILLS: frame(int(st * FPS)).save(f"still_{st}.png")
encode(frame, NF, audio[:int(TOTAL * SR)], OUT); loudnorm(OUT); print("done", OUT)
