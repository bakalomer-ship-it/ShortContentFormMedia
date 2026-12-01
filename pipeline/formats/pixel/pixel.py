"""8-bit pixel-art narrated explainer. python pixel.py spec.json out.mp4
Draws on a 180x320 canvas, upscaled x6 (nearest) to 1080x1920. Spec: {voice, speed, beats:[{vo, scene, ...}]}.
Scenes: hook, typing, voice, pixels, upload, vote. Frame 0 = hook scene fully on screen + bass/chip hit."""
import sys, os, json, numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'common'))
from kit import polish, ensure_punct, mix_report, W, H, FPS, SR, tts, tone, mix_place, encode, loudnorm
FD = os.path.join(os.path.dirname(__file__), '..', 'common', 'fonts')
S = 6; w, h = W // S, H // S
def F(sz): return ImageFont.truetype(os.path.join(FD, 'PressStart2P-Regular.ttf'), sz)
PAL = {'.': None, 'k': (20, 18, 40), 'g': (120, 130, 160), 'G': (200, 210, 230), 'o': (235, 120, 70), 'y': (255, 220, 90), 'c': (90, 230, 230), 'r': (240, 70, 90), 'w': (250, 250, 250), 'p': (170, 110, 240)}
BOT = ["......kk......",
       "......yk......",
       "..kkkkkkkkkk..",
       ".kGGGGGGGGGGk.",
       ".kGkkkkkkkkGk.",
       ".kGkcckkcckGk.",
       ".kGkcckkcckGk.",
       ".kGkkkkkkkkGk.",
       ".kGGGkrrkGGGk.",
       "..kkkkkkkkkk..",
       "...kooooook...",
       ".kkoooGGooookk",
       ".kgkoooooookgk",
       ".kgkoooooookgk",
       "..k.kkkkkkk.k.",
       "....kk..kk...."]
BG1, BG2 = (28, 24, 60), (40, 34, 84)

def sprite(d, rows, x, y, s=1, eyes=None):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            c = PAL[ch]
            if ch == 'c' and eyes: c = eyes
            if c: d.rectangle([x + i * s, y + j * s, x + i * s + s - 1, y + j * s + s - 1], fill=c)

def text(d, x, y, t, sz=8, fill='w', anchor='mm', shadow=True):
    f = F(sz); c = PAL.get(fill, fill)
    if shadow: d.text((x + 1, y + 1), t, font=f, fill=PAL['k'], anchor=anchor)
    d.text((x, y), t, font=f, fill=c, anchor=anchor)

def bgfill(d, f):
    d.rectangle([0, 0, w, h], fill=BG1)
    for k in range(0, h, 2): d.line([(0, k), (w, k)], fill=BG2 if (k // 2 + f // 4) % 9 == 0 else BG1)
    rs = np.random.default_rng(3)
    for _ in range(40):  # twinkling stars
        x, y = rs.integers(0, w), rs.integers(0, h);
        if (f // 6 + x) % 5: d.point((x, y), fill=(200, 200, 255))

def sq(freq, dur, vol=.12):
    t = np.arange(int(dur * SR)) / SR; return (np.sign(np.sin(2 * np.pi * freq * t)) * vol * np.exp(-t * 6)).astype(np.float32)

def main():
    spec = json.load(open(sys.argv[1])); out = sys.argv[2]; tmp = out + '_vo'; os.makedirs(tmp, exist_ok=True)
    B = spec['beats']; t = 0.0
    for i, b in enumerate(B):
        p = f'{tmp}/{i}.wav'; b['dur'] = tts(ensure_punct(b['vo']), p, spec.get('voice', 'am_eric'), spec.get('speed', 1.15)); b['t0'] = t; t += b['dur'] + b.get('gap', .12)
    total = t + spec.get('tail', 1.0); N = int(total * FPS)
    A = np.zeros(int(total * SR) + SR, np.float32); vo = np.zeros_like(A)
    for i, b in enumerate(B): mix_place(vo, sf.read(f'{tmp}/{i}.wav')[0].astype(np.float32), b['t0'])
    A += vo
    mix_place(A, tone(50, .8, .6, 4) + tone(100, .8, .25, 6), 0)
    for n, fr in enumerate([523, 659, 784, 1047]): mix_place(A, sq(fr, .09, .1), n * .06)
    for b in B[1:]: mix_place(A, sq(880, .07, .08), b['t0']); mix_place(A, sq(1320, .07, .06), b['t0'] + .07)
    # quiet chiptune bass loop under everything
    notes = [110, 110, 147, 131]; beat = .25
    for k in range(int(total / beat)): mix_place(A, sq(notes[(k // 2) % 4], .2, .035), k * beat)
    env = np.abs(vo); env = np.convolve(env, np.ones(1600) / 1600, 'same')
    def frame(f):
        tt = f / FPS; im = Image.new('RGB', (w, h)); d = ImageDraw.Draw(im); bgfill(d, f)
        bi = max(i for i, b in enumerate(B) if tt >= b['t0'] or i == 0); b = B[bi]; lt = tt - b['t0']; p = min(1, lt / max(.3, b['dur']))
        sc = b['scene']; blink = (f // 5) % 2
        if sc == 'hook':
            text(d, w // 2, 46, 'NO HUMAN', 16, 'r' if blink else 'w'); text(d, w // 2, 70, 'EDITED', 16, 'w'); text(d, w // 2, 94, 'THIS VIDEO', 14, 'y')
            bob = int(np.sin(tt * 8) * 2); sprite(d, BOT, w // 2 - 42, 130 + bob, 6, eyes=(255, 80, 80) if blink else PAL['c'])
            if tt < .4:  # glitch bars
                rs = np.random.default_rng(f)
                for _ in range(6):
                    y = rs.integers(0, h); im.paste(im.crop((0, y, w, y + 4)).transform((w, 4), Image.AFFINE, (1, 0, rs.integers(-12, 12), 0, 1, 0)), (0, y))
        elif sc == 'typing':
            text(d, w // 2, 28, 'STEP 1: SCRIPT', 8, 'y')
            d.rectangle([20, 50, w - 20, 160], fill=PAL['k'], outline=PAL['G'], width=2)
            lines = b['lines']; n = int(len(lines) * p * 1.2) + 1
            for k, l in enumerate(lines[:n]):
                txt = l if k < n - 1 else l[:int(len(l) * ((p * 1.2 * len(lines)) % 1 + .2))]
                text(d, 28, 64 + k * 14, txt, 8, 'c', anchor='lm', shadow=False)
            sprite(d, BOT, w // 2 - 28, 190, 4); d.rectangle([30, 256, w - 30, 266], fill=PAL['g'])
            for k in range(8):
                if (f // 3 + k) % 3 == 0: d.rectangle([36 + k * 14, 258, 44 + k * 14, 264], fill=PAL['w'])
        elif sc == 'voice':
            text(d, w // 2, 28, 'STEP 2: VOICE', 8, 'y'); sprite(d, BOT, 16, 70, 4)
            a = env[int(tt * SR): int(tt * SR) + 1].mean() if int(tt * SR) < len(env) else 0
            for k in range(10):
                hh = int(4 + min(80, a * 900 * (0.5 + abs(np.sin(k * 1.7 + tt * 12)))))
                d.rectangle([84 + k * 9, 110 - hh // 2, 89 + k * 9, 110 + hh // 2], fill=PAL['c'] if k % 2 else PAL['p'])
            text(d, w // 2, 200, '"THIS VOICE"', 10, 'w'); text(d, w // 2, 220, '= ALSO AI', 10, 'r')
        elif sc == 'pixels':
            text(d, w // 2, 28, 'STEP 3: EVERY', 8, 'y'); text(d, w // 2, 42, 'PIXEL', 8, 'y')
            rs = np.random.default_rng(11); cells = [(i, j) for j in range(16) for i in range(14)]; order = rs.permutation(len(cells))
            n = int(len(cells) * min(1, p * 1.4))
            for k in order[:n]:
                i, j = cells[k]; c = PAL[BOT[j][i]]
                if c: d.rectangle([w // 2 - 42 + i * 6, 70 + j * 6, w // 2 - 42 + i * 6 + 5, 70 + j * 6 + 5], fill=c)
            if p > .6:
                x, y = w // 2 - 42 + 9 * 6, 70 + 5 * 6; d.rectangle([x - 2, y - 2, x + 7, y + 7], outline=PAL['y'] if blink else PAL['w'])
                d.line([(x + 3, y + 10), (x + 3, 200)], fill=PAL['y']); text(d, w // 2, 214, 'EVEN THIS ONE', 8, 'y')
        elif sc == 'upload':
            text(d, w // 2, 28, 'STEP 4: UPLOAD', 8, 'y'); sprite(d, BOT, w // 2 - 28, 50, 4)
            d.rectangle([20, 140, w - 20, 160], outline=PAL['w'], width=2); q = min(1, p * 1.3)
            d.rectangle([24, 144, 24 + int((w - 48) * q), 156], fill=PAL['c'])
            text(d, w // 2, 178, f'{int(q * 100)}%', 10, 'w')
            if q >= 1: text(d, w // 2, 204, 'BY ITSELF.', 12, 'r' if blink else 'y')
        elif sc == 'vote':
            text(d, w // 2, 40, 'SHOULD IT', 12, 'w'); text(d, w // 2, 60, 'MAKE THE', 12, 'w'); text(d, w // 2, 80, 'NEXT ONE?', 12, 'y')
            for k, (lab, col) in enumerate([('YES', 'c'), ('NO', 'r')]):
                x0 = 22 + k * 70; up = (blink + k) % 2
                d.rectangle([x0, 110 + up, x0 + 62, 140 + up], fill=PAL[col], outline=PAL['w'], width=2); text(d, x0 + 31, 125 + up, lab, 12, 'k', shadow=False)
            text(d, w // 2, 160, 'COMMENT', 10, 'w'); text(d, w // 2, 174, 'YES OR NO', 10, 'c'); sprite(d, BOT, w // 2 - 21, 192, 3)
        big = im.resize((W, H), Image.NEAREST)
        if f == 0 or tt < .12: pass
        return big
    k = int(total * SR); _v, _r, A[:k] = polish(vo[:k], A[:k] - vo[:k]); print('mix', mix_report(out, _v, _r, ' '.join(b['vo'] for b in B)))
    encode(frame, N, A[:k], out); print('LUFS before', loudnorm(out), 'dur', round(total, 2))

if __name__ == '__main__': main()
