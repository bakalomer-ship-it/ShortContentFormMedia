"""Render Petty Court ep.1 'The People vs. The Last Sock' (1080x1920, 30fps)."""
import json, math, random, subprocess, sys
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont
import sprites as SP
import sprites2 as SP2
from episodes import EPISODES
EPN = int(sys.argv[1])
E = EPISODES[EPN]

W, H, FPS, SR = 1080, 1920, 30, 48000
SPLIT = 1150  # top scene / bottom satisfying footage
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
OUT = sys.argv[2]
PREVIEW = sys.argv[3:]  # optional list of times to dump stills

meta = json.load(open(f"vo{EPN}/meta.json"))
random.seed(7)

# ------------------------------------------------------------------ timeline
# (line index, gap before, visual)
plan = [
    (0, 0.03, "hook"),
    (1, 0.15, "judge"),
    (2, 0.12, "exhibit"),
    (3, 0.12, "defendant"),
    (4, 0.05, "gasp"),
    (5, 0.10, "witness"),
    # (None, 0.10, "bean"),  custody gag dropped 2026-12-01 to fit "Court is adjourned." + 0.55s tail inside 20s
    (6, 0.10, "lean"),
    (7, 0.12, "end"),
]
segs = []
t = 0.0
for li, gap, vis in plan:
    if li is None:
        # end segment carries a 0.55s tail so the last word is never cut (Omer 2026-12-01)
        dur = 0.6  # short beat keeps Shorts <=20s
        segs.append(dict(vis=vis, start=t, vo_start=None, end=t + gap + dur, line=None))
    else:
        d = meta[li]["dur"]
        pre = gap  # room for the stamp
        segs.append(dict(vis=vis, start=t, vo_start=t + pre, end=t + pre + d + (0.55 if vis == "end" else 0.07), line=li))
    t = segs[-1]["end"]
TOTAL = t
NF = int(math.ceil(TOTAL * FPS))
print("total", round(TOTAL, 2), "s")

# ---------------------------------------------------------------- captions
KEY = E["keys"] | {"GUILTY,", "GUILTY?", "GUILTY", "NOT", "NOT?", "OOOOOOH!"}
caps = []  # (t0, t1, text)
for s in segs:
    if s["line"] is None:
        continue
    m = meta[s["line"]]
    words = m["text"].upper().split()
    chunks, cur = [], []
    for w_ in words:
        cur.append(w_)
        if len(" ".join(cur)) >= 9 or w_[-1] in ".,!?":
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)
    weights = [sum(len(w) + 1 for w in c) + (4 if c[-1][-1] in ".!?" else 0) for c in chunks]
    tot = sum(weights)
    tt = s["vo_start"]
    for c, wgt in zip(chunks, weights):
        dd = m["dur"] * wgt / tot
        caps.append((tt, tt + dd, c))
        tt += dd

# ------------------------------------------------------------------- assets
judge_bored, judge_lean, judge_shout = SP.judge("bored"), SP.judge("lean"), SP.judge("shout")
clip_smug, clip_shout = SP.clip("smug"), SP.clip("shout")
sock_n, sock_p = SP.sock("nervous"), SP.sock("panic", sweat=True)
ch_smug, ch_shock = E["defendant"]("smug"), E["defendant"]("shock")
cereal = E["witness"]()
prop = E["exhibit"]()
custody = E["custody"]()
bean_frames = [SP.bean(g) for g in np.linspace(1, 0, 8)]
fonts = {}


def font(sz):
    if sz not in fonts:
        fonts[sz] = ImageFont.truetype(FONT, sz)
    return fonts[sz]


def make_bg():
    bg = Image.new("RGB", (W, SPLIT))
    d = ImageDraw.Draw(bg)
    for y in range(SPLIT):  # warm wall gradient
        k = y / SPLIT
        d.line([(0, y), (W, y)], fill=(int(92 - 30 * k), int(52 - 20 * k), int(34 - 14 * k)))
    for x in range(0, W, 135):  # panels
        d.rectangle([x + 12, 250, x + 123, 820], outline=(60, 32, 20), width=6)
        d.rectangle([x + 18, 256, x + 117, 814], outline=(120, 74, 46), width=2)
    # emblem
    d.ellipse([400, 280, 680, 560], fill=(150, 110, 40), outline=(90, 60, 20), width=10)
    d.ellipse([430, 310, 650, 530], outline=(200, 160, 70), width=6)
    d.text((540, 420), "PC", font=font(110), fill=(90, 60, 20), anchor="mm")
    return bg


BG = make_bg()


def bench(img):
    d = ImageDraw.Draw(img)
    d.rectangle([60, 880, W - 60, SPLIT], fill=(110, 62, 34), outline=(50, 25, 12), width=8)
    d.rectangle([60, 860, W - 60, 900], fill=(140, 84, 48), outline=(50, 25, 12), width=8)
    for x in range(120, W - 100, 180):
        d.rectangle([x, 930, x + 120, SPLIT - 30], outline=(80, 44, 22), width=5)


def header(img, t):
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([250, 140, 830, 230], radius=20, fill=(20, 14, 10), outline=(240, 200, 60), width=5)
    d.text((540, 185), "PETTY COURT", font=font(58), fill=(240, 200, 60), anchor="mm")
    d.text((540, 255), E["case"], font=font(30), fill=(255, 240, 220), anchor="mm")


def paste(img, spr, cx, cy, scale=1.0, rot=0):
    if scale != 1.0:
        spr = spr.resize((max(1, int(spr.width * scale)), max(1, int(spr.height * scale))), Image.BILINEAR)
    if rot:
        spr = spr.rotate(rot, resample=Image.BILINEAR, expand=True)
    img.paste(spr, (int(cx - spr.width / 2), int(cy - spr.height / 2)), spr)


def ease_out(x):
    x = min(max(x, 0), 1)
    return 1 - (1 - x) ** 3


def slam(x):  # 1.7 -> 1.0 overshoot
    x = min(max(x / 0.22, 0), 1)
    return 1 + 0.7 * (1 - x) ** 2 - 0.06 * math.sin(x * math.pi)


def text_block(img, txt, cy, size, fill, stroke=10, rot=0, scale=1.0, bgfill=None):
    if size * scale < 6:
        return
    f = font(int(size * scale))
    # never let a slammed/oversized line run off the frame (hook was cropped at frame 0)
    tw = ImageDraw.Draw(Image.new("L", (1, 1))).textlength(txt, font=f) + 2 * stroke + (60 if bgfill else 0)
    if tw > W - 70:
        scale *= (W - 70) / tw
        f = font(max(6, int(size * scale)))
    tmp = Image.new("RGBA", (W, int(size * scale * 2.2)), (0, 0, 0, 0))
    d = ImageDraw.Draw(tmp)
    if bgfill:
        bb = d.textbbox((W / 2, tmp.height / 2), txt, font=f, anchor="mm")
        d.rounded_rectangle([bb[0] - 30, bb[1] - 22, bb[2] + 30, bb[3] + 22], radius=18, fill=bgfill, outline="white", width=6)
    d.text((W / 2, tmp.height / 2), txt, font=f, fill=fill, anchor="mm", stroke_width=stroke, stroke_fill="black")
    if rot:
        tmp = tmp.rotate(rot, resample=Image.BICUBIC)
    img.paste(tmp, (0, int(cy - tmp.height / 2)), tmp)


def name_tag(img, name, t_in, t):
    if t - t_in > 2.2 or t < t_in:
        return
    x = -420 + 470 * ease_out((t - t_in) / 0.25)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([x, 300, x + 400, 370], radius=12, fill=(240, 200, 60), outline="black", width=5)
    d.text((x + 200, 335), name, font=font(36), fill="black", anchor="mm")


# ------------------------------------------------------ satisfying bottom sim
class Balls:
    def __init__(self):
        self.cx, self.cy, self.R = W / 2, SPLIT + (H - SPLIT) / 2 - 20, 330
        cols = [(255, 92, 92), (255, 200, 60), (90, 220, 140), (90, 170, 255), (200, 120, 255)]
        self.b = []
        for i, c in enumerate(cols):
            a = i * 1.3
            self.b.append(dict(x=self.cx + 120 * math.cos(a), y=self.cy - 100 + 40 * math.sin(a), vx=random.uniform(-6, 6), vy=0, c=c, r=26, trail=[]))
        self.ang = 0

    def step(self):
        self.ang += 0.02
        for p in self.b:
            for _ in range(2):
                p["vy"] += 0.45 / 2 * 2
                p["x"] += p["vx"] / 2
                p["y"] += p["vy"] / 2
                dx, dy = p["x"] - self.cx, p["y"] - self.cy
                dist = math.hypot(dx, dy)
                if dist > self.R - p["r"]:
                    nx, ny = dx / dist, dy / dist
                    vn = p["vx"] * nx + p["vy"] * ny
                    p["vx"] -= 2 * vn * nx
                    p["vy"] -= 2 * vn * ny
                    # tangential kick from spinning ring keeps it lively
                    p["vx"] += -ny * 1.2
                    p["vy"] += nx * 1.2
                    sp = math.hypot(p["vx"], p["vy"])
                    if sp < 15:
                        p["vx"] *= 15 / sp
                        p["vy"] *= 15 / sp
                    p["x"] = self.cx + nx * (self.R - p["r"])
                    p["y"] = self.cy + ny * (self.R - p["r"])
            p["trail"].append((p["x"], p["y"]))
            p["trail"] = p["trail"][-14:]

    def draw(self, img):
        d = ImageDraw.Draw(img)
        d.rectangle([0, SPLIT, W, H], fill=(16, 16, 24))
        for i in range(12):
            a0 = math.degrees(self.ang) + i * 30
            col = (40 + 15 * (i % 2), 40 + 15 * (i % 2), 70 + 20 * (i % 2))
            d.arc([self.cx - self.R - 14, self.cy - self.R - 14, self.cx + self.R + 14, self.cy + self.R + 14], a0, a0 + 28, fill=(230, 230, 255) if i % 3 == 0 else col, width=14)
        for p in self.b:
            for j, (x, y) in enumerate(p["trail"]):
                k = (j + 1) / len(p["trail"])
                r = p["r"] * k
                c = tuple(int(v * k + 16 * (1 - k)) for v in p["c"])
                d.ellipse([x - r, y - r, x + r, y + r], fill=c)
            d.ellipse([p["x"] - p["r"], p["y"] - p["r"], p["x"] + p["r"], p["y"] + p["r"]], fill=p["c"], outline="white", width=3)


balls = Balls()


# ------------------------------------------------------------------- scenes
def seg_at(t):
    for s in segs:
        if t < s["end"]:
            return s
    return segs[-1]


crumbs = [(random.uniform(380, 700), random.uniform(0, 1), random.uniform(5, 12)) for _ in range(40)]


def phone_pct(img, spr, cx, cy, sc, pct):
    paste(img, spr, cx, cy, sc)
    d = ImageDraw.Draw(img)
    d.text((cx, cy + 90 * sc), f"{pct}%", font=font(int(70 * sc)), fill=(255, 80, 80) if pct < 20 else "white", anchor="mm")


def scene(t):
    s = seg_at(t)
    lt = t - s["start"]
    vt = t - (s["vo_start"] or s["start"])
    img = BG.copy().convert("RGBA")
    shake = 0
    v = s["vis"]
    if v == "hook":
        paste(img, ch_smug, 560, 720, 0.95 * slam(lt))
        if lt > 1.4:
            x = -200 + 380 * ease_out((lt - 1.4) / 0.3)
            paste(img, clip_smug, x, 780, 0.55, rot=-8)
        text_block(img, E["hook"], 420, 74, (255, 70, 70), scale=slam(lt), rot=3)
        shake = 14 if lt < 0.25 else 0
    elif v in ("judge", "lean", "end"):
        if v == "lean":
            z = 1.0 + 0.35 * ease_out(lt / 2.5)
            paste(img, judge_lean, 540, 640 + 80 * (z - 1), 1.05 * z)
        elif v == "end":
            paste(img, judge_shout if 0.3 < vt < 1.6 else judge_bored, 540, 700, 0.95)
            if vt > 1.0:  # running gag lives on screen only (keeps the episode <=20s)
                paste(img, custody, 930, 790, 0.32, rot=-10)
                text_block(img, E["custody_text"], 925, 44, "white", stroke=8, bgfill=(30, 30, 30), scale=slam(vt - 1.0))
        else:
            paste(img, judge_bored, 540, 610, 0.95)
        if v != "lean":
            bench(img)
        if v == "judge":
            phase = abs(vt - 0.0)
            ang = -45 + 45 * min(phase / 0.18, 1)
            paste(img, SP.gavel(ang), 830, 840, 1.1)
            if phase < 0.12:
                shake = 10
            name_tag(img, "JUDGE CRUMB", s["start"], t)
        if v == "end":
            text_block(img, "GUILTY or NOT GUILTY?", 335, 84, (255, 220, 60), scale=slam(lt))
            text_block(img, "COMMENTS DECIDE", 440, 60, "white", bgfill=(200, 30, 40), scale=slam(lt - 0.25) if lt > 0.25 else 0.01)
    elif v == "exhibit":
        x = 1300 - 760 * ease_out(lt / 0.3)
        card = Image.new("RGBA", (680, 800), (250, 250, 245, 255))
        cd = ImageDraw.Draw(card)
        cd.rectangle([0, 0, 679, 799], outline=(30, 30, 30), width=6)
        # cable bent at the neck + angle marker
        pp = prop.copy()
        pp.thumbnail((580, 600))
        card.paste(pp, ((680 - pp.width) // 2, (680 - pp.height) // 2 + 10), pp)
        cd.text((340, 730), "EXHIBIT A", font=font(64), fill=(200, 30, 40), anchor="mm")
        paste(img, card, x, 680, 0.8, rot=-5)
    elif v == "defendant":
        paste(img, ch_smug, 540, 690, 1.0 + 0.05 * ease_out(lt / 1.5))
        name_tag(img, "THE DEFENDANT", s["start"], t)
        if vt > 0.9:
            text_block(img, E["def_word"], 420, 84, (255, 220, 60), rot=-5, scale=slam(vt - 0.9))
    elif v == "gasp":
        # crowd of mugs gasping
        for i, (x, y) in enumerate([(160, 820), (380, 860), (620, 840), (860, 830), (270, 650), (760, 640)]):
            d = ImageDraw.Draw(img)
            c = [(230, 90, 80), (90, 160, 230), (240, 200, 70), (120, 200, 130), (200, 130, 220), (240, 150, 60)][i]
            bob = -12 * math.sin(min(lt / 0.25, 1) * math.pi)
            d.rounded_rectangle([x - 80, y - 90 + bob, x + 80, y + 90 + bob], radius=24, fill=c, outline="black", width=6)
            d.arc([x + 60, y - 50 + bob, x + 130, y + 40 + bob], 270, 90, fill="black", width=14)
            d.ellipse([x - 50, y - 50 + bob, x - 10, y - 5 + bob], fill="white", outline="black", width=4)
            d.ellipse([x + 10, y - 50 + bob, x + 50, y - 5 + bob], fill="white", outline="black", width=4)
            d.ellipse([x - 35, y - 35 + bob, x - 22, y - 20 + bob], fill="black")
            d.ellipse([x + 22, y - 35 + bob, x + 35, y - 20 + bob], fill="black")
            d.ellipse([x - 18, y + 15 + bob, x + 18, y + 60 + bob], fill=(60, 10, 10), outline="black", width=4)
        shake = 8 if lt < 0.3 else 0
    elif v == "witness":
        x = -300 + 760 * ease_out(lt / 0.3)
        paste(img, cereal, x, 700, 0.95)
        name_tag(img, E["wit_tag"], s["start"], t)
        if vt > 1.2:
            text_block(img, E["wit_word"], 400, 80, (120, 220, 255), rot=4, scale=slam(vt - 1.2))
    elif v == "bean":
        k = min(max((lt - 0.5) / 0.6, 0), 1)
        fr = bean_frames[int(k * (len(bean_frames) - 1))]
        z = 1.0 + 0.5 * ease_out((lt - 0.3) / 1.4)
        paste(img, fr, 540, 640, 1.25 * z)
    header(img, t)
    return img, shake


def captions(img, t):
    for t0, t1, words in caps:
        if t0 <= t < t1:
            f = font(96)
            d = ImageDraw.Draw(img)
            txt = " ".join(words)
            pop = 1 + 0.25 * max(0, 1 - (t - t0) / 0.08)
            f = font(int(96 * pop))
            total = d.textlength(txt, font=f)
            x = W / 2 - total / 2
            y = 1040
            for w_ in words:
                col = (255, 220, 60) if w_ in KEY else (255, 255, 255)
                d.text((x, y), w_, font=f, fill=col, stroke_width=12, stroke_fill="black", anchor="lm")
                x += d.textlength(w_ + " ", font=f)
            return


def frame(i):
    t = i / FPS
    top, shake = scene(t)
    out = Image.new("RGB", (W, H), (0, 0, 0))
    dx = random.randint(-shake, shake) if shake else 0
    dy = random.randint(-shake, shake) if shake else 0
    out.paste(top.convert("RGB"), (dx, dy))
    balls.step()
    balls.draw(out)
    ImageDraw.Draw(out).rectangle([0, SPLIT - 6, W, SPLIT + 6], fill=(240, 200, 60))
    captions(out, t)
    return out


# -------------------------------------------------------------------- audio
def build_audio():
    n = int((TOTAL + 0.1) * SR)
    mix = np.zeros(n)
    tt = np.arange(n) / SR

    def add(sig, at, gain=1.0):
        i = int(at * SR)
        j = min(n, i + len(sig))
        if i < n:
            mix[i:j] += sig[: j - i] * gain

    def env(L, a=0.002, dcy=0.2):
        x = np.arange(int(L * SR)) / SR
        return np.minimum(x / a, 1) * np.exp(-x / dcy)

    def boom():
        x = np.arange(int(1.2 * SR)) / SR
        f = 70 * np.exp(-x * 1.5) + 38
        s = np.sin(2 * np.pi * np.cumsum(f) / SR)
        return np.tanh(3 * s) * env(1.2, 0.003, 0.35)

    def knock():
        x = np.arange(int(0.25 * SR)) / SR
        s = np.sin(2 * np.pi * 180 * x) * 0.8 + np.random.randn(len(x)) * 0.5
        return s * env(0.25, 0.001, 0.035)

    def whoosh(L=0.35):
        s = np.random.randn(int(L * SR))
        s = np.convolve(s, np.ones(30) / 30, "same")
        x = np.linspace(0, 1, len(s))
        return s * np.sin(np.pi * x) ** 2 * 3

    def ding():
        x = np.arange(int(1.0 * SR)) / SR
        return (np.sin(2 * np.pi * 1320 * x) + 0.5 * np.sin(2 * np.pi * 1980 * x)) * env(1.0, 0.002, 0.3) * 0.5

    def dun():
        x = np.arange(int(1.6 * SR)) / SR
        return (np.sin(2 * np.pi * 55 * x) + 0.4 * np.sin(2 * np.pi * 110 * x)) * env(1.6, 0.01, 0.6)

    # music bed: plucky bass walk, 100 bpm
    beat = 60 / 100
    notes = [55, 65.4, 73.4, 65.4, 49, 58.3, 65.4, 58.3]
    k = 0
    tb = 0.0
    while tb < TOTAL:
        f = notes[k % len(notes)]
        x = np.arange(int(beat * SR)) / SR
        add((np.sin(2 * np.pi * f * x) + 0.3 * np.sin(2 * np.pi * 2 * f * x)) * env(beat, 0.005, 0.18), tb, 0.10)
        if k % 2 == 1:
            add(np.random.randn(int(0.05 * SR)) * env(0.05, 0.001, 0.01), tb, 0.04)
        tb += beat / 2
        k += 1
    # duck music under silence (bean)
    for s in segs:
        if s["vis"] == "bean":
            a, b = int(s["start"] * SR), int(s["end"] * SR)
            mix[a:b] *= 0.0

    for s in segs:
        st, vs = s["start"], s["vo_start"]
        if s["vis"] == "hook":
            add(boom(), st, 0.9)
        elif s["vis"] == "judge":
            add(knock(), vs, 1.0)
        elif s["vis"] == "exhibit":
            add(whoosh(), st, 0.5)
            add(ding(), st + 0.3, 0.6)
        elif s["vis"] == "defendant":
            add(whoosh(0.25), st, 0.4)
        elif s["vis"] == "witness":
            add(whoosh(0.3), st, 0.5)
            add(ding(), vs + 1.2, 0.5)
        elif s["vis"] == "bean":
            add(dun(), st + 0.5, 0.9)
        elif s["vis"] == "lean":
            add(whoosh(0.6), st, 0.3)
        elif s["vis"] == "end":
            add(boom(), st, 0.8)
        if s["line"] is not None:
            v, sr = sf.read(meta[s["line"]]["file"])
            add(v, vs, 1.0)
    mix = mix / max(1e-6, np.abs(mix).max()) * 0.92
    sf.write("mix.wav", mix.astype(np.float32), SR)


if __name__ == "__main__":
    if PREVIEW:
        for ts in PREVIEW:
            i = int(float(ts) * FPS)
            for k in range(i):
                balls.step()
            frame(i).save(f"still_{ts}.png")
            balls.__init__()
        sys.exit()
    build_audio()
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-i", "mix.wav", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
                          "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
    for i in range(NF):
        p.stdin.write(frame(i).tobytes())
        if i % 150 == 0:
            print("frame", i, "/", NF, flush=True)
    p.stdin.close()
    p.wait()
    print("done", OUT)
