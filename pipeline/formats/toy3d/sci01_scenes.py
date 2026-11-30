"""Scenes for sci01 (why onions make you cry), toy-like low-poly 3D. Palette: gold, burgundy, beige, olive, deep blue."""
import math, random
GOLD, BURG, BEIGE, OLIVE, BLUE = (0.75, 0.42, 0.08), (0.45, 0.06, 0.1), (0.85, 0.76, 0.6), (0.42, 0.48, 0.2), (0.05, 0.16, 0.35)

def _kitchen(h):
    h['studio']()
    h['obj']('cube', 'board', (0, 0, .1), (2.6, 1.7, .1), h['mat']('wood', (0.35, 0.16, 0.06), .8), bevel=.05)

def _onion(h, name='onion', loc=(0, 0, 1.05), s=1.0):
    m = h['mat']('onionskin', GOLD, .55)
    o = h['obj']('sphere', name, loc, (s, s, s * .9), m, seg=14)
    tip = h['obj']('cone', name + '_tip', (0, 0, .95 * s), (.22 * s / s, .22, .45), m, seg=8); tip.parent = o; tip.scale = (.22, .22, .45)
    tip.location = (0, 0, 1.15); return o

def build_hook(ctx):
    h = ctx.h; _kitchen(h); o = _onion(h)
    n = ctx.nframes
    for f in range(1, n + 1, 2):  # nervous wobble
        h['key'](o, f, rot=(math.sin(f * .9) * .12, math.cos(f * .7) * .1, f * .02))
    # menacing green haze puffs already leaking
    gm = h['mat']('gas', (0.3, 0.9, 0.15), .4, emit=4)
    for k in range(10):
        p = h['obj']('ico', f'puff{k}', (random.uniform(-.8, .8), random.uniform(-.5, .5), 1.6), (.12, .12, .12), gm)
        h['key'](p, 1, loc=(p.location.x, p.location.y, 1.5 + k * .05), scale=(.12, .12, .12)); h['key'](p, n, loc=(p.location.x * 1.8, p.location.y, 3.0 + k * .12), scale=(.2, .2, .2))
    h['camera']([(1, (0, -7.5, 3.2)), (n, (0, -5.2, 2.6))], (0, 0, 1.2), lens=40, dof=2.8)
    return ['onion']

def build_chop(ctx):
    h = ctx.h; _kitchen(h); n = ctx.nframes
    m = h['mat']('onionskin', GOLD, .55); inner = h['mat']('inner', (0.95, 0.92, 0.8), .5)
    L = h['obj']('sphere', 'half_l', (0, 0, 1.0), (1, 1, .9), m, seg=14); R = h['obj']('sphere', 'half_r', (0, 0, 1.0), (1, 1, .9), m, seg=14)
    for o, side in ((L, -1), (R, 1)):  # cut each sphere in half with a boolean box
        cut = h['obj']('cube', o.name + '_cut', (-side * 1.0, 0, 1), (1, 1.2, 1.2)); cut.hide_render = True; cut.display_type = 'WIRE'; cut.parent = o; cut.location = (-side * 1.0, 0, 0); cut.scale = (1, 1.3, 1.3)
        md = o.modifiers.new('cut', 'BOOLEAN'); md.object = cut; md.operation = 'DIFFERENCE'
        face = h['obj']('cyl', o.name + '_face', (0, 0, 1.0), (.95, .85, .01), inner, rot=(0, math.pi / 2, 0)); face.parent = o; face.location = (0, 0, 0); face.scale = (.85, .95, .01)
    blade = h['obj']('cube', 'knife', (0, 0, 4), (.03, 1.4, .45), h['mat']('steel', (0.8, 0.8, 0.85), .25, metal=1))
    hand = h['obj']('cube', 'handle', (0, 1.9, 4), (.08, .6, .22), h['mat']('burg', BURG, .5)); hand.parent = blade; hand.location = (0, 2.0 / 1.4, 0)
    hit = max(4, n // 3)
    h['key'](blade, 1, loc=(0, -.3, 4)); h['key'](blade, hit, loc=(0, -.3, 1.0)); h['key'](blade, n, loc=(0, -.3, 1.05))
    for o, side in ((L, -1), (R, 1)):
        h['key'](o, hit, loc=(0, 0, 1.0), rot=(0, 0, 0)); h['key'](o, min(n, hit + 6), loc=(side * .55, 0, .95), rot=(0, side * .35, 0)); h['key'](o, n, loc=(side * .65, 0, .95), rot=(0, side * .4, 0))
    # released enzyme sparkles
    em = h['mat']('enzyme', (1.0, 0.85, 0.3), .3, emit=3)
    for k in range(14):
        sp = h['obj']('ico', f'enz{k}', (0, 0, 1.2), (.0, .0, .0), em)
        a = k / 14 * math.tau; h['key'](sp, hit, scale=(0, 0, 0), loc=(0, 0, 1.2)); h['key'](sp, n, scale=(.06, .06, .06), loc=(math.cos(a) * .4, math.sin(a) * .5 - .5, 1.3 + (k % 3) * .3))
    h['camera']([(1, (2.5, -6.5, 3.4)), (n, (1.2, -5.0, 2.4))], (0, 0, 1.1), lens=38, dof=2.8)
    return ['knife', 'enz3']

def build_gas(ctx):
    h = ctx.h; _kitchen(h); n = ctx.nframes; inner = h['mat']('inner', (0.95, 0.92, 0.8), .5)
    for side in (-1, 1): h['obj']('sphere', f'h{side}', (side * .65, 0, .7), (.9, .9, .6), inner, seg=14)
    gm = h['mat']('gas', (0.3, 0.9, 0.15), .4, emit=4)
    random.seed(4)
    for k in range(40):
        p = h['obj']('ico', f'g{k}', (0, 0, 1), (.1, .1, .1), gm); x0, y0 = random.uniform(-1, 1), random.uniform(-.6, .6); d = random.uniform(0, .4)
        h['key'](p, 1, loc=(x0, y0, .9 + d), scale=(.06, .06, .06)); h['key'](p, n, loc=(x0 * .3, y0 * .3 - .5, 4.2 + d * 3), scale=(.16, .16, .16))
    h['obj']('ico', 'cloud', (0, -.4, 4.4), (.01, .01, .01))
    h['camera']([(1, (0, -6.5, 1.6)), (n, (0, -6.8, 4.0))], (0, 0, 2.6), lens=32)
    return ['g5', 'cloud']

def build_eye(ctx):
    h = ctx.h; h['studio']((0.82, 0.74, 0.6)); n = ctx.nframes
    eye = h['obj']('sphere', 'eye', (0, 0, 2), (1.3, 1.3, 1.3), h['mat']('white', (0.95, 0.95, 0.93), .3), seg=24, flat=False)
    iris = h['obj']('cyl', 'iris', (0, -1.27, 2), (.55, .55, .05), h['mat']('iris', BLUE, .3), rot=(math.pi / 2, 0, 0), seg=24); iris.parent = eye; iris.matrix_parent_inverse = eye.matrix_world.inverted()
    pup = h['obj']('cyl', 'pupil', (0, -1.31, 2), (.25, .25, .05), h['mat']('pupil', (0.02, 0.02, 0.03), .2), rot=(math.pi / 2, 0, 0), seg=20); pup.parent = eye; pup.matrix_parent_inverse = eye.matrix_world.inverted()
    tm = h['mat']('tear', (0.45, 0.75, 1.0), .05, emit=.4)
    for k in range(9):
        tr = h['obj']('sphere', f'tear{k}', (.9 if k % 2 else -.9, -1.0, 1.4), (.12, .12, .17), tm, seg=12, flat=False)
        st = 1 + k * max(1, n // 10); h['key'](tr, 1, loc=(tr.location.x, -1.0, 1.4), scale=(0, 0, 0)); h['key'](tr, st, loc=(tr.location.x, -1.0, 1.4), scale=(.12, .12, .17)); h['key'](tr, min(n, st + 8), loc=(tr.location.x * 1.05, -1.05, .1), scale=(.12, .12, .17))
    gm = h['mat']('gas', (0.3, 0.9, 0.15), .4, emit=4)
    for k in range(12):
        p = h['obj']('ico', f'g{k}', (0, 0, 0), (.1, .1, .1), gm); a = k * 2.4
        h['key'](p, 1, loc=(math.cos(a) * 2.2, -1.5, .3 + k * .1)); h['key'](p, n, loc=(math.cos(a) * 1.4, -1.6, 1.2 + k * .05))
    for f in range(1, n + 1, 3): h['key'](eye, f, rot=(math.sin(f * .5) * .08, 0, math.sin(f * .3) * .1))
    h['camera']([(1, (0, -6.5, 2.2)), (n, (.4, -4.8, 2.0))], (0, 0, 1.9), lens=40, dof=3.5)
    return ['eye', 'tear2']

def build_ice(ctx):
    h = ctx.h; _kitchen(h); n = ctx.nframes; o = _onion(h); o.location = (0, 0, 1.0)
    h['rigid'](h['bpy'].data.objects['board'], passive=True); h['rigid'](h['bpy'].data.objects['floor'], passive=True)
    im = h['mat']('ice', (0.75, 0.9, 1.0), .1, emit=.15)
    random.seed(7)
    for k in range(10):
        c = h['obj']('cube', f'ice{k}', (random.uniform(-1.6, 1.6), random.uniform(-1, 1), 3 + k * .5), (.22, .22, .22), im, rot=(random.random(), random.random(), random.random()), bevel=.04)
        h['rigid'](c, mass=.3)
    h['camera']([(1, (-2.2, -6.5, 3.6)), (n, (-1.0, -5.4, 2.6))], (0, 0, 1.0), lens=36, dof=3)
    return ['onion', 'ice3']

def build_vote(ctx):
    h = ctx.h; _kitchen(h); n = ctx.nframes; o = _onion(h)
    for f in range(1, n + 1, 2): h['key'](o, f, rot=(0, 0, f * .25), loc=(0, 0, 1.05 + abs(math.sin(f * .4)) * .3))
    h['camera']([(1, (0, -6, 2.6)), (n, (0, -5.4, 2.2))], (0, 0, 1.3), lens=40)
    return ['onion']
