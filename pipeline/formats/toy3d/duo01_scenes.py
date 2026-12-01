"""Clay-3D comedy duo: Salt vs Pepper. Smooth matte 'plasticine' shakers with googly eyes on a kitchen counter."""
import math, random
SALT, PEP, CAP, TILE = (0.95, 0.93, 0.88), (0.12, 0.1, 0.09), (0.75, 0.75, 0.78), (0.35, 0.55, 0.6)

def clay(h, name, rgb): return h['mat'](name, rgb, .85)

def shaker(h, name, x, rgb):
    bpy = h['bpy']; bpy.ops.object.empty_add(location=(x, 0, 0)); root = bpy.context.active_object; root.name = name
    parts = [h['obj']('cyl', name + '_body', (x, 0, .85), (.55, .55, .85), clay(h, name + 'c', rgb), seg=32, flat=False, bevel=.12),
             h['obj']('sphere', name + '_cap', (x, 0, 1.75), (.58, .58, .45), clay(h, 'cap', CAP), seg=32, flat=False)]
    for k in range(5):
        a = k * math.tau / 5; parts.append(h['obj']('sphere', f'{name}_hole{k}', (x + math.cos(a) * .22, math.sin(a) * .22, 2.18), (.05, .05, .03), clay(h, 'hole', (0.05, 0.05, 0.05)), seg=8, flat=False))
    for s in (-1, 1):
        parts.append(h['obj']('sphere', f'{name}_eye{s}', (x + s * .2, -.5, 1.15), (.16, .1, .19), clay(h, 'white', (1, 1, 1)), seg=20, flat=False))
        parts.append(h['obj']('sphere', f'{name}_pup{s}', (x + s * .2, -.6, 1.12), (.07, .05, .08), clay(h, 'black', (0.02, 0.02, 0.02)), seg=12, flat=False))
    parts.append(h['obj']('sphere', name + '_mouth', (x, -.53, .82), (.14, .04, .05), clay(h, 'mouthc', (0.35, 0.05, 0.08)), seg=12, flat=False))
    for o in parts: o.parent = root; o.matrix_parent_inverse = root.matrix_world.inverted()
    return root

def counter(h):
    h['studio']((0.5, 0.3, 0.16))
    h['obj']('cube', 'wall', (0, 2.6, 2.5), (6, .1, 3), clay(h, 'tile', TILE))

def talk(h, o, n, a, b, amp=.12, squash=True):
    for f in range(a, min(n, b) + 1, 2):
        u = abs(math.sin((f - a) * .9)); h['key'](o, f, loc=(o.location.x, 0, u * amp), scale=(1 + u * .05, 1 + u * .05, 1 - u * .06) if squash else None)
    h['key'](o, min(n, b + 2), loc=(o.location.x, 0, 0), scale=(1, 1, 1))

def build_duo(ctx):
    h = ctx.h; n = ctx.nframes; a = ctx.args; counter(h)
    S = shaker(h, 'salt', -.9, SALT); P = shaker(h, 'pepper', .9, PEP)
    who = S if a.get('speaker') == 'salt' else P; other = P if who is S else S
    for o in (S, P): h['key'](o, 1, loc=(o.location.x, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1))
    # face each other a bit
    h['key'](S, 1, rot=(0, 0, -.3)); h['key'](P, 1, rot=(0, 0, .3))
    talk(h, who, n, 1, n - 2, a.get('amp', .14))
    if a.get('lean'): h['key'](who, n, rot=(0, (.25 if who is S else -.25), (-.3 if who is S else .3)), loc=(who.location.x * .85, 0, 0))
    for k, (kind, rgb) in enumerate(a.get('props', [])):  # foods pop in by the speaker
        st = 1 + int(k * n / max(1, len(a['props']))); x = -2.9 + k * .55 if who is S else 2.9 - k * .55
        if kind == 'fry': o = h['obj']('cube', f'prop{k}', (x, .3, .5), (.08, .08, .5), clay(h, f'p{k}', rgb), rot=(0, .2, 0), bevel=.03)
        elif kind == 'wedge': o = h['obj']('cone', f'prop{k}', (x, .3, .4), (.4, .4, .4), clay(h, f'p{k}', rgb), rot=(math.pi / 2, 0, 0), seg=3, flat=False)
        else: o = h['obj']('cube', f'prop{k}', (x, .3, .24), (.24, .24, .24), clay(h, f'p{k}', rgb), bevel=.08)
        b0 = tuple(o.scale); h['key'](o, 1, scale=(0, 0, 0)); h['key'](o, st, scale=(0, 0, 0)); h['key'](o, min(n, st + 4), scale=tuple(v * 1.2 for v in b0)); h['key'](o, min(n, st + 7), scale=b0)
    if a.get('sneeze'):
        hit = int(n * .45)
        for f in range(1, hit, 2): h['key'](P, f, rot=(-.15 * f / hit, 0, .3), loc=(.9, 0, .1 * f / hit))
        h['key'](P, hit, rot=(.35, 0, .3), loc=(.9, -.2, .05)); h['key'](P, min(n, hit + 6), rot=(0, 0, .3), loc=(.9, 0, 0))
        dm = clay(h, 'dust', (0.25, 0.22, 0.2)); random.seed(3)
        for k in range(30):
            d = h['obj']('ico', f'dust{k}', (.9, -.4, 2.0), (.0, .0, .0), dm)
            h['key'](d, hit, scale=(0, 0, 0), loc=(.9, -.4, 2.0)); h['key'](d, n, scale=(.05, .05, .05), loc=(.9 + random.uniform(-2.2, 1), -1.5 - random.uniform(0, 1.5), 1.2 + random.uniform(0, 2)))
    cams = {'two': ((0, -8, 2.6), (0, -7, 2.2), (0, 0, 1.2)), 'salt': ((-2.0, -6.0, 2.0), (-1.7, -5.4, 1.9), (-1.4, 0, 1.1)),
            'pepper': ((1.6, -5.6, 2.0), (1.3, -4.9, 1.9), (.9, 0, 1.3))}[a.get('cam', 'two')]
    h['camera']([(1, cams[0]), (n, cams[1])], cams[2], lens=36, dof=4)
    return ['salt', 'pepper', 'salt_cap', 'pepper_cap']
