"""Chalkboard history-fact Short. python chalk.py spec.json out.mp4
Spec: {voice, speed, beats:[{vo, draw:[elements]}], ...}. Each beat's elements are revealed (chalk-written) during its VO.
Element types (optional 'until': beat index at which the element is erased): text {t,x,y,sz,color}, line {pts,w,color}, tri {pts}, circle {c,r}, rect {box}, brace {x0,x1,y,label}.
Frame 0 = hook beat fully written + chalk-dust flash + bass hit (hook rule)."""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'common'))
from kit import mix_report, W, H, FPS, SR, tts, tone, mix_place, encode, loudnorm, wrap
FD = os.path.join(os.path.dirname(__file__), '..', 'common', 'fonts')
def F(sz): return ImageFont.truetype(os.path.join(FD, 'Kalam-Bold.ttf'), sz)
COL = {'w': (240, 240, 232), 'y': (250, 222, 110), 'p': (245, 160, 190), 'b': (140, 200, 250), 'o': (250, 170, 90)}
rng = np.random.default_rng(7)

def board():
    b = np.zeros((H, W, 3), np.float32); b[:] = (34, 58, 46)
    n = rng.normal(0, 1, (H // 8, W // 8)); n = np.array(Image.fromarray(((n + 3) * 40).clip(0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
    b += ((n - .5) * 22)[..., None]
    for _ in range(14):  # eraser smudges
        x, y, r = rng.integers(0, W), rng.integers(0, H), rng.integers(120, 380)
        yy, xx = np.ogrid[:H, :W]; m = np.exp(-(((xx - x) / r) ** 2 + ((yy - y) / (r * .4)) ** 2))
        b += (m * 14)[..., None]
    b[:40] = b[-40:] = (92, 62, 38); b[:, :40] = b[:, -40:] = (92, 62, 38)  # wood frame
    return Image.fromarray(b.clip(0, 255).astype(np.uint8))
GRAIN = (rng.random((H, W)) > .22).astype(np.uint8) * 255

def draw_el(d, e, p):
    """Draw element e with reveal progress p in [0,1] onto mask draw d (L mode, colour via separate layer)."""
    t = e['type']
    if t == 'text':
        f = F(e['sz']); lines = wrap(d, e['t'], f, e.get('maxw', W - 160)); s = ' / '.join(lines)
        total = sum(len(l) for l in lines); n = int(round(total * p)); lh = e['sz'] * 1.15
        y0 = e['y'] - lh * (len(lines) - 1) / 2
        for i, l in enumerate(lines):
            k = max(0, min(len(l), n)); n -= len(l)
            if k <= 0: continue
            full_w = d.textlength(l, font=f); x0 = e['x'] - full_w / 2 if e.get('anchor', 'm') == 'm' else e['x']
            d.text((x0, y0 + i * lh), l[:k], font=f, fill=255, anchor='lm')
    elif t in ('line', 'tri', 'rect'):
        pts = e['pts'] if t != 'rect' else [(e['box'][0], e['box'][1]), (e['box'][2], e['box'][1]), (e['box'][2], e['box'][3]), (e['box'][0], e['box'][3]), (e['box'][0], e['box'][1])]
        if t == 'tri': pts = pts + [pts[0]]
        segs = list(zip(pts[:-1], pts[1:])); L = [np.hypot(b[0] - a[0], b[1] - a[1]) for a, b in segs]; goal = sum(L) * p
        for (a, b), l in zip(segs, L):
            if goal <= 0: break
            q = min(1, goal / l); d.line([a, (a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q)], fill=255, width=e.get('w', 10)); goal -= l
    elif t == 'circle':
        (cx, cy), r = e['c'], e['r']; d.arc([cx - r, cy - r, cx + r, cy + r], -90, -90 + 360 * p, fill=255, width=e.get('w', 10))
    elif t == 'brace':
        x0, x1, y = e['x0'], e['x1'], e['y']; xm = x0 + (x1 - x0) * p
        d.line([(x0, y - 20), (x0, y), (xm, y)], fill=255, width=8)
        if p >= 1: d.line([(x1, y), (x1, y - 20)], fill=255, width=8)
        if p > .5 and e.get('label'):
            f = F(e.get('sz', 64)); d.text(((x0 + x1) / 2, y + 55), e['label'], font=f, fill=255, anchor='mm')

def main():
    spec = json.load(open(sys.argv[1])); out = sys.argv[2]; tmp = out + '_vo'; os.makedirs(tmp, exist_ok=True)
    beats = spec['beats']; t = 0.0; audio_parts = []
    for i, b in enumerate(beats):
        p = f'{tmp}/{i}.wav'; dur = tts(b['vo'], p, spec.get('voice', 'bm_george'), spec.get('speed', 1.12))
        b['t0'], b['dur'] = t, dur; t += dur + b.get('gap', .18)
    total = t + spec.get('tail', 1.2); N = int(total * FPS)
    import soundfile as sf
    A = np.zeros(int(total * SR) + SR, np.float32)
    for i, b in enumerate(beats):
        mix_place(A, sf.read(f'{tmp}/{i}.wav')[0].astype(np.float32), b['t0'])
    vo = A.copy()
    # SFX: bass hit + chalk-dust burst at 0, chalk taps at each beat start
    mix_place(A, tone(55, .7, .55, 5) + tone(110, .7, .2, 7), 0)
    def tap(): n = rng.normal(0, 1, int(.06 * SR)).astype(np.float32); return n * np.exp(-np.arange(len(n)) / SR * 60) * .25
    for b in beats[1:]: mix_place(A, tap(), b['t0'])
    mix_place(A, tone(880, .25, .18, 10), beats[-1]['t0'])
    BG = board()
    def frame(f):
        tt = f / FPS; mask = Image.new('L', (W, H), 0); dm = ImageDraw.Draw(mask); cols = []
        layers = []; cur = max(i for i, b in enumerate(beats) if tt >= b['t0'] or i == 0)
        for bi, b in enumerate(beats):
            if tt < b['t0'] and bi > 0: break
            els = b['draw']; span = max(.3, b['dur'] * .85)
            for j, e in enumerate(els):
                if bi == 0: pr = 1.0  # hook fully on screen at frame 0
                else:
                    s0 = b['t0'] + span * j / len(els); pr = min(1, max(0, (tt - s0) / (span / len(els))))
                if pr <= 0 or ('until' in e and cur >= e['until']): continue
                m = Image.new('L', (W, H), 0); draw_el(ImageDraw.Draw(m), e, pr); layers.append((m, COL[e.get('color', 'w')]))
            if b.get('erase_after') and bi + 1 < len(beats) and tt >= beats[bi + 1]['t0']: layers = []
        img = BG.copy()
        for m, c in layers:
            m = Image.fromarray((np.array(m, np.uint16) * GRAIN // 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8))
            img.paste(Image.new('RGB', (W, H), c), (0, 0), m)
        if 1 / FPS <= tt < .3:  # chalk-dust flash (frame 0 stays crisp)
            a = 1 - tt / .3; img = Image.blend(img, Image.new('RGB', (W, H), (235, 240, 230)), a * .4)
        if tt < 1.6:  # slow push-in through the first 1.6s so the opening keeps moving
            z = 1 + .07 * min(1, tt / 1.6); cw, ch = int(W / z), int(H / z); x0, y0 = (W - cw) // 2, int((H - ch) * .3)
            img = img.crop((x0, y0, x0 + cw, y0 + ch)).resize((W, H), Image.BICUBIC)
        if tt < .5:  # shake
            dx = int(np.sin(tt * 90) * 16 * (1 - tt / .5)); img = img.transform(img.size, Image.AFFINE, (1, 0, dx, 0, 1, 0))
        return img
    k = int(total * SR); print('mix', mix_report(out, vo[:k], A[:k] - vo[:k]))
    encode(frame, N, A[:k], out); print('LUFS before', loudnorm(out), 'dur', round(total, 2))

if __name__ == '__main__': main()
