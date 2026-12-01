"""History-3D ep1: Tulip Mania. Toy-like low-poly dioramas. Palette: gold, burgundy, beige, olive, deep blue.
Builders read ctx.args for variants (camera, flags)."""
import math, random
GOLD, BURG, BEIGE, OLIVE, BLUE, WHITE = (0.85, 0.55, 0.1), (0.45, 0.04, 0.08), (0.8, 0.7, 0.52), (0.3, 0.38, 0.1), (0.03, 0.12, 0.3), (0.92, 0.9, 0.85)
_M = {}
def M(h, name, rgb, rough=.6, metal=0., emit=0.):
    if name not in _M or _M[name].name not in h['bpy'].data.materials: _M[name] = h['mat'](name, rgb, rough, metal, emit)
    return _M[name]

def tulip(h, name, loc, s=1., striped=True, petal_rgb=BURG):
    """Root empty named `name` (keyframe it for scale/pop-in); petals named name_p0..p5 form a cup."""
    bpy = h['bpy']
    bpy.ops.object.empty_add(location=loc); root = bpy.context.active_object; root.name = name
    parts = [h['obj']('cyl', name + '_stem', (loc[0], loc[1], loc[2] + .8 * s), (.045 * s, .045 * s, .8 * s), M(h, 'stem', OLIVE), seg=8)]
    for k in range(6):
        a = k * math.tau / 6; r = (.17 if k % 2 else .2) * s
        mat = M(h, 'petal_w', WHITE, .5) if (striped and k % 2) else M(h, 'petal', petal_rgb, .5)
        p = h['obj']('sphere', f'{name}_p{k}', (loc[0] + math.cos(a) * r, loc[1] + math.sin(a) * r, loc[2] + 1.95 * s), (.2 * s, .12 * s, .42 * s), mat, rot=(math.sin(a) * -.25, math.cos(a) * .25, a + math.pi / 2), seg=10)
        parts.append(p)
    lf = h['obj']('sphere', name + '_leaf', (loc[0] + .2 * s, loc[1], loc[2] + .55 * s), (.09 * s, .3 * s, .6 * s), M(h, 'leaf', OLIVE), rot=(0, .45, math.pi / 2), seg=8); parts.append(lf)
    for o in parts: o.parent = root; o.matrix_parent_inverse = root.matrix_world.inverted()
    return root

def house(h, name, loc, s=1., rgb=BURG):
    b = h['obj']('cube', name, (loc[0], loc[1], loc[2] + .9 * s), (.5 * s, .45 * s, .9 * s), M(h, 'brick_' + str(rgb), rgb, .7), bevel=.02)
    for k in range(3):  # stepped gable
        g = h['obj']('cube', f'{name}_g{k}', (loc[0], loc[1], loc[2] + (1.9 + k * .22) * s), ((.45 - k * .14) * s, .44 * s, .11 * s), M(h, 'brick_' + str(rgb), rgb, .7))
    for r in range(3):
        for c in (-1, 1):
            h['obj']('cube', f'{name}_w{r}{c}', (loc[0] + c * .2 * s, loc[1] - .46 * s, loc[2] + (.5 + r * .45) * s), (.09 * s, .01, .14 * s), M(h, 'win', WHITE, .3))
    return b

def person(h, name, loc, rgb=BLUE, s=1.):
    body = h['obj']('cyl', name, (loc[0], loc[1], loc[2] + .55 * s), (.28 * s, .28 * s, .55 * s), M(h, 'cloth_' + str(rgb), rgb, .7), seg=12)
    hd = h['obj']('sphere', name + '_head', (loc[0], loc[1], loc[2] + 1.35 * s), (.22 * s, .22 * s, .22 * s), M(h, 'skin', (0.85, 0.66, 0.5), .6), seg=12)
    hat = h['obj']('cyl', name + '_hat', (loc[0], loc[1], loc[2] + 1.58 * s), (.26 * s, .26 * s, .06 * s), M(h, 'hat', (0.08, 0.07, 0.07), .6), seg=12)
    hd.parent = body; hat.parent = body; hd.matrix_parent_inverse = body.matrix_world.inverted(); hat.matrix_parent_inverse = body.matrix_world.inverted()
    return body

def table(h, loc=(0, 0, 0), w=3.2, d=1.6):
    t = h['obj']('cube', 'table', (loc[0], loc[1], .9), (w / 2, d / 2, .06), M(h, 'wood', (0.35, 0.17, 0.06), .7), bevel=.03)
    for x in (-1, 1):
        for y in (-1, 1): h['obj']('cube', f'leg{x}{y}', (loc[0] + x * (w / 2 - .15), loc[1] + y * (d / 2 - .15), .45), (.06, .06, .45), M(h, 'wood', (0.35, 0.17, 0.06), .7))
    return t

def paper(h, name, loc, rot=(0, 0, 0)):
    return h['obj']('cube', name, loc, (.22, .3, .004), M(h, 'paper', (0.95, 0.9, 0.75), .8), rot=rot)

def coin(h, name, loc):
    return h['obj']('cyl', name, loc, (.25, .25, .04), M(h, 'gold', GOLD, .3, 1.), seg=16)

def push(h, n, frm, to, tgt, lens=40, dof=None):
    h['camera']([(1, frm), (n, to)], tgt, lens=lens, dof=dof)

# ---------------- scenes ----------------
def build_hook(ctx):
    h = ctx.h; h['studio'](); n = ctx.nframes; a = ctx.args
    # scale balance: beam + two pans; tulip left, canal house right
    h['obj']('cyl', 'post', (0, 0, 1.2), (.08, .08, 1.2), M(h, 'gold', GOLD, .3, 1.), seg=10)
    beam = h['obj']('cube', 'beam', (0, 0, 2.45), (1.9, .06, .05), M(h, 'gold', GOLD, .3, 1.))
    pans = []
    for side in (-1, 1):
        pan = h['obj']('cyl', f'pan{side}', (side * 1.7, 0, 1.55), (.65, .65, .04), M(h, 'gold', GOLD, .3, 1.), seg=20); pans.append(pan)
    t = tulip(h, 'tulip', (-1.7, 0, 1.6), .8); hs = house(h, 'house', (1.7, 0, 1.6), .6)
    for f in range(1, n + 1, 2):  # balance wobbles to level
        ang = .18 * math.exp(-f / (n * .45)) * math.cos(f * .5)
        h['key'](beam, f, rot=(0, ang, 0))
        for side, pan, obj in ((-1, pans[0], t), (1, pans[1], hs)):
            dz = -side * math.sin(ang) * 1.7
            h['key'](pan, f, loc=(side * 1.7, 0, 1.55 + dz)); h['key'](obj, f, loc=(obj.location.x, 0, obj.location.z if False else (1.6 + dz)))
    frm, to = ((0, -9.5, 3.2), (0, -7.6, 2.8)) if not a.get('outro') else ((-4, -7.5, 3.2), (4, -7.5, 3.2))
    push(h, n, frm, to, (0, 0, 2.3), lens=30)
    return ['tulip_p0', 'house']

def build_map(ctx):
    h = ctx.h; h['studio']((0.25, 0.3, 0.4)); n = ctx.nframes; random.seed(3)
    h['obj']('cube', 'land', (0, 0, .15), (5, 7, .15), M(h, 'grass', (0.35, 0.45, 0.15), .9), bevel=.12)
    for k in range(5): h['obj']('cube', f'canal{k}', (0, -4 + k * 2, .31), (4.6, .18, .02), M(h, 'water', BLUE, .2))
    for k in range(18): house(h, f'h{k}', (random.uniform(-4, 4), random.uniform(-6, 6), .3), random.uniform(.25, .4), random.choice([BURG, (0.6, 0.3, 0.15), BEIGE]))
    for k in range(14):
        c = h['obj']('cone', f'tree{k}', (random.uniform(-4.5, 4.5), random.uniform(-6.5, 6.5), .7), (.2, .2, .45), M(h, 'tree', OLIVE), seg=8)
    push(h, n, (0, -14, 9), (0, -9, 6.5), (0, 1, 0), lens=35)
    return ['h3']

def build_field(ctx):
    h = ctx.h; h['studio']((0.35, 0.25, 0.15)); n = ctx.nframes
    rows = []
    cols = [BURG, GOLD, (0.75, 0.25, 0.45), WHITE]
    for r in range(5):
        for c in range(6):
            t = tulip(h, f't{r}{c}', (-2.5 + c * 1.0, r * 1.2, 0), .5, striped=False, petal_rgb=cols[(r + c) % 4]); rows.append(t)
            st = 1 + int((r * 6 + c) / 30 * n * .6); h['key'](t, 1, scale=(0, 0, 0)); h['key'](t, st, scale=(0, 0, 0)); h['key'](t, min(n, st + 6), scale=(1, 1, 1))
    push(h, n, (-3, -6, 3.5), (2, -5.5, 2.8), (0, 2, .6), lens=35)
    return ['t02']

def build_macro(ctx):
    h = ctx.h; h['studio']((0.2, 0.15, 0.12)); n = ctx.nframes
    t = tulip(h, 'tulip', (0, 0, 0), 1.2)
    if ctx.args.get('virus'):
        vm = M(h, 'virus', (0.3, 0.9, 0.5), .4, emit=3.)
        for k in range(8):
            v = h['obj']('ico', f'v{k}', (0, 0, 0), (.09, .09, .09), vm); a0 = k * math.tau / 8
            for f in range(1, n + 1, 3): h['key'](v, f, loc=(math.cos(a0 + f * .12) * .9, math.sin(a0 + f * .12) * .9, 2.3 + .2 * math.sin(f * .3 + k)))
    ang0 = ctx.args.get('a0', 0)
    path = [(f, (math.sin(ang0 + f * .02) * 3.2, -math.cos(ang0 + f * .02) * 3.2, 2.9)) for f in range(1, n + 1, 4)] + [(n, (math.sin(ang0 + n * .02) * 3.2, -math.cos(ang0 + n * .02) * 3.2, 2.9))]
    h['camera'](path, (0, 0, 2.2), lens=45, dof=2.2)
    return ['tulip_p1', 'v2' if ctx.args.get('virus') else 'tulip_p3']

def build_tavern(ctx):
    h = ctx.h; h['studio']((0.3, 0.2, 0.12)); n = ctx.nframes; table(h)
    ppl = [person(h, 'p0', (-2.2, 0, 0), BLUE), person(h, 'p1', (2.2, 0, 0), BURG), person(h, 'p2', (0, 1.6, 0), OLIVE)]
    pp = paper(h, 'contract', (-1.2, 0, .98))
    route = [(-1.2, 0), (1.2, 0), (0, .6), (-1.2, 0)]
    step = max(3, n // (3 * ctx.args.get('loops', 2)))
    f = 1; i = 0
    while f <= n:
        x, y = route[i % 3]; h['key'](pp, f, loc=(x, y, .98), rot=(0, 0, i * 1.1)); f += step; i += 1
    for k, p in enumerate(ppl):
        for g in range(1, n + 1, 4): h['key'](p, g, rot=(0, math.sin(g * .5 + k) * .08, 0))
    if ctx.args.get('ground'):  # cutaway: soil block below the table with bulbs inside
        h['obj']('cube', 'soil', (0, -1.6, -1.1), (2.4, .6, 1.0), M(h, 'soil', (0.25, 0.13, 0.05), .9))
        for k in range(4): h['obj']('sphere', f'bulb{k}', (-1.5 + k, -2.25, -1.0), (.22, .22, .28), M(h, 'bulb', (0.75, 0.55, 0.3), .6), seg=10)
        push(h, n, (0, -7, 1.5), (0, -6, .4), (0, -1, -.4), lens=35)
        return ['bulb1', 'contract']
    push(h, n, (-3.5, -8.5, 4.2), (-2.2, -7.5, 3.6), (0, .3, 1.0), lens=30)
    return ['contract', 'p1']

def build_coins(ctx):
    h = ctx.h; h['studio']((0.3, 0.22, 0.15)); n = ctx.nframes; topple = ctx.args.get('topple')
    h['obj']('cube', 'base', (0, 0, .1), (1.8, 1.8, .1), M(h, 'wood', (0.35, 0.17, 0.06), .7), bevel=.03)
    cs = []
    N = 22
    for k in range(N):
        c = coin(h, f'c{k}', (random.uniform(-.03, .03), random.uniform(-.03, .03), .24 + k * .085)); cs.append(c)
        if not topple:
            st = 1 + int(k / N * (n - 6)); h['key'](c, 1, loc=(0, 0, 6)); h['key'](c, st, loc=(0, 0, 6)); h['key'](c, st + 4, loc=c.location[:] if False else (0, 0, .24 + k * .085))
    if topple:
        h['rigid'](h['bpy'].data.objects['base'], passive=True); h['rigid'](h['bpy'].data.objects['floor'], passive=True)
        for c in cs: h['rigid'](c, mass=.05)
        pusher = h['obj']('cube', 'pusher', (-1.5, 0, 1.4), (.3, .6, .5)); pusher.hide_render = True
        h['rigid'](pusher, passive=True); pusher.rigid_body.kinematic = True
        h['key'](pusher, 1, loc=(-1.6, 0, 1.4)); h['key'](pusher, 5, loc=(-1.1, 0, 1.4)); h['key'](pusher, 9, loc=(2.0, 0, 1.4))
        push(h, n, (0, -5, 2.2), (0, -6, 2.6), (0, 0, .9), lens=36)
    else:
        push(h, n, (0, -4.6, 1.2), (0, -4.6, 2.4), (0, 0, 1.2), lens=38)
    return ['c21' if not topple else 'base']

def build_auction(ctx):
    h = ctx.h; h['studio']((0.32, 0.22, 0.14)); n = ctx.nframes
    pod = h['obj']('cube', 'podium', (0, 3, .7), (.6, .4, .7), M(h, 'wood', (0.35, 0.17, 0.06), .7), bevel=.03)
    a = person(h, 'auctioneer', (0, 3.6, 0), BURG, 1.2)
    ham = h['obj']('cube', 'gavel', (.4, 2.9, 1.5), (.25, .08, .08), M(h, 'wood2', (0.2, 0.1, 0.04), .6))
    for f in range(1, n + 1, 3): h['key'](ham, f, loc=(.4, 2.9, 1.5 + (.25 if (f // 6) % 2 else 0)))
    for r in range(3):
        for c in range(4):
            x, y = -1.8 + c * 1.2, 1.0 - r * 1.3
            h['obj']('cube', f'seat{r}{c}', (x, y, .45), (.35, .35, .05), M(h, 'chair', BLUE, .6)); h['obj']('cube', f'back{r}{c}', (x, y + .33, .85), (.35, .04, .4), M(h, 'chair', BLUE, .6))
    if ctx.args.get('empty_push'):
        push(h, n, (0, -6, 2.2), (0, -3.0, 1.4), (0, 0.5, .8), lens=35)
        return ['seat11', 'auctioneer']
    push(h, n, (-3, -7, 3.5), (-1.5, -6, 3), (0, 1.5, 1.0), lens=35)
    return ['auctioneer', 'seat11']

def build_papers(ctx):
    h = ctx.h; h['studio']((0.3, 0.22, 0.15)); n = ctx.nframes; random.seed(9)
    for k in range(16):
        p = paper(h, f'pp{k}', (0, 0, 0)); x, y = random.uniform(-1.6, 1.6), random.uniform(-1, 1); z0 = 3.5 + random.uniform(0, 1.5)
        for f in range(1, n + 1, 3):
            u = f / n; h['key'](p, f, loc=(x + math.sin(u * 6 + k) * .4, y, max(.02, z0 - u * 4.2)), rot=(math.sin(u * 7 + k) * .8, math.cos(u * 5 + k) * .6, u * 3 + k))
    push(h, n, (0, -6.5, 2.4), (0, -5.5, 1.8), (0, 0, 1.2), lens=35)
    return ['pp3']

def build_archive(ctx):
    h = ctx.h; h['studio']((0.3, 0.22, 0.15)); n = ctx.nframes; table(h, w=3.6, d=2.2)
    for k in range(5):
        b = h['obj']('cube', f'book{k}', (-1.3 + k * .65, 0, 1.0), (.28, .4, .05 + .02 * (k % 2)), M(h, 'cover' + str(k % 3), [BURG, BLUE, OLIVE][k % 3], .7), bevel=.01)
        h['obj']('cube', f'page{k}', (-1.3 + k * .65, 0, 1.06 + .02 * (k % 2)), (.26, .37, .01), M(h, 'paper', (0.95, 0.9, 0.75), .8))
    if ctx.args.get('glass'):
        ring = h['obj']('torus', 'glass', (-1.6, -.1, 1.45), (.3, .3, .3), M(h, 'gold', GOLD, .3, 1.)); ring.rotation_euler = (0, 0, 0)
        hdl = h['obj']('cube', 'glass_h', (0, 0, 0), (.6, .06, .06), M(h, 'wood2', (0.2, 0.1, 0.04), .6)); hdl.parent = ring; hdl.location = (1.6, 0, 0); hdl.scale = (2, .2, .2)
        h['key'](ring, 1, loc=(-1.6, -.1, 1.45)); h['key'](ring, n, loc=(1.4, -.1, 1.45))
    push(h, n, (0, -3.4, 4.6), (.6, -2.6, 3.6), (0, 0, 1.0), lens=35)
    return ['book2', 'glass' if ctx.args.get('glass') else 'book4']

def build_press(ctx):
    h = ctx.h; h['studio']((0.3, 0.22, 0.15)); n = ctx.nframes
    for x in (-1, 1): h['obj']('cube', f'col{x}', (x * 1.1, 0, 1.4), (.15, .15, 1.4), M(h, 'wood', (0.35, 0.17, 0.06), .7))
    h['obj']('cube', 'top', (0, 0, 2.85), (1.3, .25, .15), M(h, 'wood', (0.35, 0.17, 0.06), .7))
    bed = h['obj']('cube', 'bed', (0, 0, .5), (.9, .7, .1), M(h, 'iron', (0.2, 0.2, 0.22), .4, .8))
    plate = h['obj']('cube', 'platen', (0, 0, 1.8), (.8, .6, .08), M(h, 'iron', (0.2, 0.2, 0.22), .4, .8))
    period = max(6, n // 3)
    for f in range(1, n + 1, 2):
        ph = (f % period) / period; h['key'](plate, f, loc=(0, 0, 1.8 - (1.15 if .4 < ph < .55 else 0)))
    for k in range(3):
        p = paper(h, f'pam{k}', (0, 0, .62)); s0 = 1 + int((k + .55) * period)
        h['key'](p, 1, loc=(0, 0, .62), scale=(0, 0, 0)); h['key'](p, min(n, s0), loc=(0, 0, .62), scale=(.22, .3, .004)); h['key'](p, min(n, s0 + 8), loc=(2.4 + k * .3, -1.2, .05 + k * .02), rot=(0, 0, k), scale=(.22, .3, .004))
    push(h, n, (-2.5, -6, 2.8), (-1.2, -5, 2.2), (0, 0, 1.2), lens=35)
    return ['platen', 'pam0']
