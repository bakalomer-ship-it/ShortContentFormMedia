"""Emoji marble race: python race.py spec.json out.mp4 [stills...]
spec: {"title": "WHICH SNACK WINS?", "racers": [["🍕","PIZZA"],...6-8], "seed": 3, "length": 7000}"""
import json, math, sys, os, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'common'))
import numpy as np, pymunk, soundfile as sf
from PIL import Image, ImageDraw
from kit import *
S = json.load(open(sys.argv[1])); OUT = sys.argv[2]; STILLS = [float(x) for x in sys.argv[3:]]
R = S['racers']; N = len(R); L = S.get('length', 7000); SEED = S.get('seed', 1)
COLS = [(229,72,77),(62,99,221),(48,164,108),(255,178,36),(142,78,198),(18,165,148),(214,64,159),(240,110,40)]
def build(seed):
    rnd = random.Random(seed); sp = pymunk.Space(); sp.gravity = (0, 1100)
    st = sp.static_body; segs = []
    def wall(a, b, r=8):
        s = pymunk.Segment(st, a, b, r); s.elasticity = .5; s.friction = .4; sp.add(s); segs.append((a, b, r))
    wall((20, -400), (20, L + 400)); wall((W-20, -400), (W-20, L + 400))
    pegs = []; y = 600
    while y < L - 700:
        kind = rnd.choice(['pegs', 'pegs', 'ramp', 'spinner'])
        if kind == 'pegs':
            for row in range(4):
                off = 60 if row % 2 else 0
                for x in range(90 + off, W - 60, 120):
                    if rnd.random() < .85:
                        c = pymunk.Circle(st, 14, (x, y + row * 110)); c.elasticity = .6; sp.add(c); pegs.append((x, y + row * 110))
            y += 520
        elif kind == 'ramp':
            if rnd.random() < .5: wall((20, y), (W - 190, y + 160)); wall((190, y + 330), (W - 20, y + 170))
            else: wall((W - 20, y), (190, y + 160)); wall((W - 190, y + 330), (20, y + 170))
            y += 480
        else:
            b = pymunk.Body(body_type=pymunk.Body.KINEMATIC); b.position = (W / 2, y + 150); b.angular_velocity = rnd.choice([-2.2, 2.2])
            s = pymunk.Segment(b, (-260, 0), (260, 0), 12); s.elasticity = .7; sp.add(b, s); segs.append(('spin', b))
            for x in (150, W - 150):
                c = pymunk.Circle(st, 22, (x, y + 150)); c.elasticity = .6; sp.add(c); pegs.append((x, y + 150))
            y += 420
    wall((20, L - 300), (W / 2 - 70, L - 80)); wall((W - 20, L - 300), (W / 2 + 70, L - 80))
    balls = []
    for i in range(N):
        b = pymunk.Body(1, pymunk.moment_for_circle(1, 0, 42)); b.position = (110 + i * (W - 220) / max(1, N - 1), 120 + rnd.random() * 40)
        c = pymunk.Circle(b, 42); c.elasticity = .55; c.friction = .5; sp.add(b, c); balls.append(b)
    return sp, segs, pegs, balls
def simulate(seed, maxt=40):
    sp, segs, pegs, balls = build(seed); traj = []; finish = {}; hits = []
    h = sp.add_collision_handler(0, 0) if hasattr(sp, 'add_collision_handler') else None
    for f in range(int(maxt * FPS)):
        for _ in range(4): sp.step(1 / (FPS * 4))
        traj.append([(b.position.x, b.position.y, b.angle) for b in balls])
        for i, b in enumerate(balls):
            if i not in finish and b.position.y > L - 60: finish[i] = f
        if len(finish) == N or (finish and f > min(finish.values()) + FPS * 3): break
    return segs, pegs, traj, finish
# pick a seed whose race lasts 18-30s
for sd in range(SEED, SEED + 40):
    segs, pegs, traj, finish = simulate(sd)
    if finish and 18 * FPS < min(finish.values()) < 30 * FPS: break
win = min(finish, key=finish.get); FW = finish[win]; print("seed", sd, "winner", R[win][1], "at", round(FW / FPS, 1))
INTRO = 0  # race starts at frame 0 (explosive open)
END = FW + int(3.5 * FPS); NF = END
order_at = lambda f: sorted(range(N), key=lambda i: -traj[min(f, len(traj) - 1)][i][1])
# camera follows leader (smoothed)
cam = []; c = 0
for f in range(NF):
    p = traj[min(f, len(traj) - 1)]; ly = max(q[1] for q in p); tgt = min(max(ly - H * .55, -200), L - H + 100)
    c = c + (tgt - c) * .12 if f else tgt; cam.append(c)
# audio: VO + bass hit + peg clicks when leader speed changes
audio = np.zeros(int((NF / FPS + 2) * SR), np.float32)
mix_place(audio, tone(55, .6, .5, 5), 0); mix_place(audio, tone(110, .6, .25, 7), 0)
os.makedirs('vo_race', exist_ok=True)
d0 = tts(S.get('intro_vo', "Pick your marble. Now!"), 'vo_race/a.wav', voice='am_puck', speed=1.15)
mix_place(audio, sf.read('vo_race/a.wav')[0].astype(np.float32), .05)
d1 = tts(f"And the winner is... {R[win][1].lower()}!", 'vo_race/b.wav', voice='am_puck', speed=1.1)
mix_place(audio, sf.read('vo_race/b.wav')[0].astype(np.float32), FW / FPS + .2)
rnd = random.Random(1)
for f in range(1, min(NF, len(traj))):
    for i in range(N):
        vy = traj[f][i][1] - traj[f - 1][i][1]; vy0 = traj[f - 1][i][1] - traj[max(0, f - 2)][i][1]
        if vy0 - vy > 6 and rnd.random() < .5: mix_place(audio, tone(rnd.choice([660, 880, 990, 1320]), .08, .05, 40), f / FPS)
for k_, fr in enumerate([523, 659, 784]): mix_place(audio, tone(fr, .5, .2, 5), FW / FPS + k_ * .12)
EM = [emoji(e, 70) for e, _ in R]
bg = Image.new("RGB", (W, H), (20, 22, 30))
def frame(f):
    cy = cam[f]; img = bg.copy(); d = ImageDraw.Draw(img); tf = min(f, len(traj) - 1)
    for k in range(0, L + 400, 400):  # distance stripes
        yy = k - cy
        if -10 < yy < H: d.line([(20, yy), (W - 20, yy)], fill=(32, 35, 48), width=4)
    fy = L - 60 - cy
    if -40 < fy < H + 40:
        for x in range(20, W - 20, 40): d.rectangle([x, fy, x + 20, fy + 20], fill="white" if (x // 40) % 2 else (20, 22, 30))
    for s in segs:
        if s[0] == 'spin':
            b = s[1]; ang = b.angular_velocity * f / FPS; cx_, cy_ = b.position
            dx, dy = 260 * math.cos(ang), 260 * math.sin(ang); d.line([(cx_ - dx, cy_ - dy - cy), (cx_ + dx, cy_ + dy - cy)], fill=(255, 214, 10), width=24)
        else:
            (a, b, r) = s; d.line([(a[0], a[1] - cy), (b[0], b[1] - cy)], fill=(120, 130, 160), width=2 * r)
    for (x, y) in pegs:
        if -30 < y - cy < H + 30: d.ellipse([x - 14, y - cy - 14, x + 14, y - cy + 14], fill=(200, 205, 225))
    order = order_at(tf)
    for i in range(N):
        x, y, a = traj[tf][i]; yy = y - cy
        if -60 < yy < H + 60:
            d.ellipse([x - 44, yy - 44, x + 44, yy + 44], fill=COLS[i % 8], outline="white", width=4)
            e = EM[i].rotate(-math.degrees(a), resample=Image.BICUBIC, expand=False); img.paste(e, (int(x - e.width / 2), int(yy - e.height / 2)), e)
    # leaderboard
    d.rounded_rectangle([30, 1450, 330, 1450 + 64 * min(N, 4) + 20], 24, fill=(0, 0, 0))
    for r_, i in enumerate(order[:4]):
        yy = 1470 + r_ * 64; img.paste(emoji(R[i][0], 48), (50, yy), emoji(R[i][0], 48))
        d.text((115, yy + 26), f"{r_+1}. {R[i][1]}"[:12], font=font(36), fill="white", anchor="lm")
    # hook banner first 2.2s, title after
    if f < 2.2 * FPS:
        sh = int(14 * math.sin(f * 2) * max(0, 1 - f / 20))
        d.rectangle([0, 1000 + sh, W, 1220 + sh], fill=(255, 214, 10)); text_block(d, W // 2, 1110 + sh, S.get('hook', 'PICK ONE. NOW!'), 96, fill=(18, 18, 24))
    else:
        text_block(d, W // 2, 140, S['title'], 64, stroke=5)
    if f >= FW:
        k = min(1, (f - FW) / 8); d.rectangle([0, 700, W, 1150], fill=(255, 214, 10))
        e = emoji(R[win][0], int(220 * k) + 1); img.paste(e, (W // 2 - e.width // 2, 760), e)
        text_block(d, W // 2, 1070, f"WINNER: {R[win][1]}!", 80, fill=(18, 18, 24))
    if f < 4: img = Image.blend(img, Image.new("RGB", (W, H), "white"), .6 * (1 - f / 4))
    return img
for st in STILLS: frame(min(NF - 1, int(st * FPS))).save(f"still_{st}.png")
encode(frame, NF, audio[:int(NF / FPS * SR)], OUT); loudnorm(OUT); print("done", OUT, "winner", R[win][1], "dur", round(NF / FPS, 1))
json.dump({"winner": R[win][1], "seed": sd, "duration": NF / FPS}, open(OUT + '.json', 'w'))
