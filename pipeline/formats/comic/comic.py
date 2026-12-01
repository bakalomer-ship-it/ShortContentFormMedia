"""Comic-book narrated explainer. python comic.py spec.json out.mp4
One full-screen comic panel per VO beat. Spec: {voice, speed, beats:[{vo, bg, caption, burst:{t,x,y,color}, art:[{e,x,y,size,anim}]}], end_hold}
anim: bob | shake | pop | spin | float. Panels slide in, every panel slowly pushes in (continuous motion),
frame 0 = first panel complete with burst + caption (hook rule)."""
import sys, os, json, numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'common'))
from kit import polish, ensure_punct, mix_report, W, H, FPS, SR, tts, tone, mix_place, encode, loudnorm, emoji, wrap
FD = os.path.join(os.path.dirname(__file__), '..', 'common', 'fonts')
def BANG(sz): return ImageFont.truetype(os.path.join(FD, 'Bangers-Regular.ttf'), sz)
def CAP(sz): return ImageFont.truetype(os.path.join(FD, 'ComicNeue-Bold.ttf'), sz)
INK = (15, 15, 20)

def halftone(col, seed):
    im = Image.new('RGB', (W, H), tuple(col)); d = ImageDraw.Draw(im); dark = tuple(max(0, c - 40) for c in col)
    for y in range(0, H, 36):
        for x in range((y // 36) % 2 * 18, W, 36):
            r = 4 + 7 * (x + y) / (W + H); d.ellipse([x - r, y - r, x + r, y + r], fill=dark)
    # speed lines from centre
    rs = np.random.default_rng(seed); cx, cy = W / 2, H * .45
    for _ in range(28):
        a = rs.uniform(0, 2 * np.pi); r0 = rs.uniform(500, 650)
        d.polygon([(cx + np.cos(a) * r0, cy + np.sin(a) * r0), (cx + np.cos(a + .02) * 1600, cy + np.sin(a + .02) * 1600), (cx + np.cos(a - .02) * 1600, cy + np.sin(a - .02) * 1600)], fill=tuple(min(255, c + 30) for c in col))
    return im

def inked(ch, size):
    """Emoji with thick black comic outline and flattened colours."""
    e = emoji(ch, size); a = e.getchannel('A'); pad = 16
    big = Image.new('RGBA', (e.width + 2 * pad, e.height + 2 * pad), (0, 0, 0, 0))
    out = a.point(lambda v: 255 if v > 40 else 0); out = ImageOps.expand(out, pad).filter(ImageFilter.MaxFilter(13))
    big.paste(Image.new('RGBA', big.size, INK + (255,)), (0, 0), out)
    flat = e.convert('RGB').quantize(12).convert('RGB'); flat.putalpha(a); big.alpha_composite(flat, (pad, pad)); return big

def burst(d, cx, cy, text, sz, col, t):
    n = 14; rr = []
    for k in range(n * 2):
        ang = k * np.pi / n + t * .8; r = (sz * 2.1 if k % 2 == 0 else sz * 1.35)
        rr.append((cx + np.cos(ang) * r * 1.35, cy + np.sin(ang) * r * .8))
    d.polygon(rr, fill=tuple(col), outline=INK, width=10)
    f = BANG(sz); d.text((cx, cy), text, font=f, fill='white', anchor='mm', stroke_width=8, stroke_fill=INK)

def caption(d, text, y=150):
    f = CAP(56); lines = wrap(d, text, f, 820); lh = 66; h = len(lines) * lh + 50
    d.rectangle([90, y, 990, y + h], fill=(255, 236, 120), outline=INK, width=8)
    for i, l in enumerate(lines): d.text((120, y + 25 + i * lh), l, font=f, fill=INK)

def main():
    s = json.load(open(sys.argv[1])); out = sys.argv[2]; tmp = out + '_vo'; os.makedirs(tmp, exist_ok=True)
    B = s['beats']; t = 0.0
    for i, b in enumerate(B):
        b['dur'] = tts(ensure_punct(b['vo']), f'{tmp}/{i}.wav', s.get('voice', 'af_nicole'), s.get('speed', 1.15)); b['t0'] = t; t += b['dur'] + s.get('gap', .1)
    total = t + s.get('end_hold', 1.2); N = int(total * FPS); k = int(total * SR)
    A = np.zeros(k + SR, np.float32)
    for i, b in enumerate(B): mix_place(A, sf.read(f'{tmp}/{i}.wav')[0].astype(np.float32), b['t0'])
    vo = A.copy()
    rs = np.random.default_rng(1)
    def whoosh(): n = rs.normal(0, 1, int(.25 * SR)).astype(np.float32); env = np.sin(np.linspace(0, np.pi, len(n))); return n * env * .06
    mix_place(A, tone(48, .8, .6, 4) + tone(96, .8, .25, 6), 0); mix_place(A, whoosh(), 0)
    for b in B[1:]: mix_place(A, whoosh(), b['t0']); mix_place(A, tone(1400, .08, .08, 25), b['t0'] + .18)
    bgs = [halftone(b.get('bg', (80, 170, 240)), i) for i, b in enumerate(B)]
    arts = [[(inked(a['e'], a['size']), a) for a in b.get('art', [])] for b in B]
    def panel(i, lt):
        b = B[i]; im = bgs[i].copy(); d = ImageDraw.Draw(im)
        for img, a in arts[i]:
            x, y, an = a['x'], a['y'], a.get('anim', 'bob'); sc = 1.0; ang = 0
            if an == 'bob': y += np.sin(lt * 6) * 22
            elif an == 'shake': x += np.sin(lt * 50) * 10; y += np.cos(lt * 43) * 6
            elif an == 'pop': sc = min(1, .3 + lt / .25) * (1 + .05 * np.sin(lt * 8))
            elif an == 'spin': ang = lt * 160
            elif an == 'float': y -= lt * 60; x += np.sin(lt * 3) * 30
            g = img if sc == 1 and ang == 0 else img.resize((max(1, int(img.width * sc)), max(1, int(img.height * sc)))).rotate(ang, expand=True)
            im.paste(g, (int(x - g.width / 2), int(y - g.height / 2)), g)
        if b.get('burst'): u = b['burst']; burst(d, u['x'], u['y'], u['t'], u.get('sz', 120), u.get('color', (230, 50, 60)), lt)
        if b.get('caption'): caption(d, b['caption'])
        d.rectangle([0, 0, W - 1, H - 1], outline=INK, width=26)
        z = 1 + .05 * min(1, lt / max(1, b['dur']))  # continuous push-in
        cw, ch = int(W / z), int(H / z); return im.crop(((W - cw) // 2, (H - ch) // 2, (W - cw) // 2 + cw, (H - ch) // 2 + ch)).resize((W, H))
    def frame(f):
        tt = f / FPS; i = max(j for j, b in enumerate(B) if tt >= b['t0'] or j == 0); lt = tt - B[i]['t0']
        cur = panel(i, max(0, lt))
        if i > 0 and lt < .2:  # slide in from right over previous panel
            prev = panel(i - 1, tt - B[i - 1]['t0']); off = int(W * (1 - lt / .2) ** 2); prev.paste(cur, (off, 0)); cur = prev
        if f > 0 and tt < .3:  # hit flash
            cur = Image.blend(cur, Image.new('RGB', (W, H), 'white'), (.3 - tt) / .3 * .5)
        return cur
    _v, _r, A[:k] = polish(vo[:k], A[:k] - vo[:k]); print('mix', mix_report(out, _v, _r, ' '.join(b['vo'] for b in B)))
    encode(frame, N, A[:k], out); print('LUFS before', loudnorm(out), 'dur', round(total, 2))

if __name__ == '__main__': main()
