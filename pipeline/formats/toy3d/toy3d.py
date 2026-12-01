"""Minimal toy-like 3D explainer (Omer's history-3d SPEC look), Blender Cycles CPU + PIL overlays.
python toy3d.py spec.json out.mp4 [--fps3d 15]
Spec: {id, voice, speed, scenes_module, beats:[{vo, scene, sub, top?, callouts:[{anchor,text}], sfx:[[t,kind]]}], end_hold}
- scenes_module: python file next to the spec exposing build_<scene>(ctx) that builds objects/animation/camera
  for ctx.nframes frames and returns a list of anchor object names for callouts.
- sub: subtitle; wrap key words in *stars* to highlight them in gold.
- top: big counter/title at the top centre (string, or [from, to, suffix] to count).
3D renders at 540x960 (fps3d), overlays + audio composed at 1080x1920 30fps. Frame 0 always has subtitle + top text."""
import sys, os, json, importlib.util, subprocess, numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'common'))
from kit import mix_report, W, H, FPS, SR, tts, tone, mix_place, encode, loudnorm, font, wrap, polish, backdrop, ensure_punct
from asr import align_words
from PIL import Image, ImageDraw, ImageFont
GOLD, WHITE = (255, 200, 60), (255, 255, 255)

# ---------------- Blender side ----------------
def blender_helpers():
    import bpy, mathutils
    H_ = {}
    def reset():
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = int(os.environ.get('TOY3D_SAMPLES', 16)); s.cycles.use_denoising = True
        s.render.resolution_x, s.render.resolution_y = 540, 960; s.render.image_settings.file_format = 'PNG'
        s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Punchy'
        w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.42, 0.3, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
        return s
    def mat(name, rgb, rough=.6, metal=0., emit=0., alpha=1.):
        m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
        p.inputs['Base Color'].default_value = (*rgb, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
        if emit: p.inputs['Emission Color'].default_value = (*rgb, 1); p.inputs['Emission Strength'].default_value = emit
        if alpha < 1: p.inputs['Alpha'].default_value = alpha
        return m
    def obj(kind, name, loc=(0, 0, 0), scale=(1, 1, 1), m=None, rot=(0, 0, 0), seg=16, flat=True, bevel=0):
        ops = {'cube': lambda: bpy.ops.mesh.primitive_cube_add(), 'sphere': lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2),
               'ico': lambda: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2), 'cyl': lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=seg),
               'cone': lambda: bpy.ops.mesh.primitive_cone_add(vertices=seg), 'plane': lambda: bpy.ops.mesh.primitive_plane_add(), 'torus': lambda: bpy.ops.mesh.primitive_torus_add()}
        ops[kind](); o = bpy.context.active_object; o.name = name; o.location = loc; o.scale = scale; o.rotation_euler = rot
        if m: o.data.materials.append(m)
        if not flat: bpy.ops.object.shade_smooth()
        if bevel: md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 3
        return o
    def studio(floor_rgb=(0.55, 0.42, 0.3)):
        obj('plane', 'floor', (0, 0, 0), (40, 40, 1), mat('floor', floor_rgb, .9))
        bpy.ops.object.light_add(type='AREA', location=(3, -3, 6)); k = bpy.context.active_object; k.data.energy = 700; k.data.size = 6; k.rotation_euler = (0.6, 0, 0.6)
        bpy.ops.object.light_add(type='AREA', location=(-4, 2, 3)); r = bpy.context.active_object; r.data.energy = 300; r.data.size = 4; r.rotation_euler = (1.2, 0, -2.2)
    def camera(path, target, lens=50, dof=None, nframes=30):
        """path: list of (frame, (x,y,z)); camera tracks `target` (location tuple)."""
        bpy.ops.object.empty_add(location=target); tgt = bpy.context.active_object; tgt.name = 'cam_target'
        bpy.ops.object.camera_add(location=path[0][1]); c = bpy.context.active_object; c.data.lens = lens
        con = c.constraints.new('TRACK_TO'); con.target = tgt; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'
        for f, p in path: c.location = p; c.keyframe_insert('location', frame=f)
        if dof: c.data.dof.use_dof = True; c.data.dof.focus_object = tgt; c.data.dof.aperture_fstop = dof
        bpy.context.scene.camera = c; return c
    def key(o, frame, loc=None, rot=None, scale=None):
        if loc is not None: o.location = loc; o.keyframe_insert('location', frame=frame)
        if rot is not None: o.rotation_euler = rot; o.keyframe_insert('rotation_euler', frame=frame)
        if scale is not None: o.scale = scale; o.keyframe_insert('scale', frame=frame)
    def rigid(o, passive=False, mass=1.):
        bpy.context.view_layer.objects.active = o; bpy.ops.rigidbody.object_add(); o.rigid_body.type = 'PASSIVE' if passive else 'ACTIVE'; o.rigid_body.mass = mass
    H_.update(reset=reset, mat=mat, obj=obj, studio=studio, camera=camera, key=key, rigid=rigid, bpy=bpy, mathutils=mathutils)
    return H_

def render_beat(mod, scene, nframes, outdir, anchors_out):
    import bpy
    from bpy_extras.object_utils import world_to_camera_view
    Hh = blender_helpers(); s = Hh['reset'](); s.frame_start, s.frame_end = 1, nframes; s.render.fps = 15
    class Ctx: pass
    ctx = Ctx(); ctx.nframes = nframes; ctx.h = Hh; ctx.args = getattr(render_beat, 'args', {})
    anchors = getattr(mod, 'build_' + scene)(ctx) or []
    if s.rigidbody_world: s.rigidbody_world.point_cache.frame_end = nframes; bpy.ops.ptcache.bake_all(bake=True)
    os.makedirs(outdir, exist_ok=True); s.render.filepath = os.path.join(outdir, 'f_####')
    an = {}
    for f in range(1, nframes + 1):
        s.frame_set(f); an[f] = {}
        for a in anchors:
            o = bpy.data.objects[a]; p = world_to_camera_view(s, s.camera, o.matrix_world.translation); an[f][a] = (p.x, 1 - p.y)
    json.dump(an, open(anchors_out, 'w'))
    bpy.ops.render.render(animation=True)

# ---------------- compositing ----------------
def subtitle(img, text, y=1380, upto=None):
    """Caption from the ORIGINAL script; words appear as they are spoken (upto = number of words said so far)."""
    d = ImageDraw.Draw(img); f = font(66); plain = text.replace('*', '')
    lines = wrap(d, plain, f, 900); lh = 82; bh = len(lines) * lh + 40
    backdrop(img, (60, y - 20, W - 60, y - 20 + bh))
    gold = set(); on = False; words = []
    for tok in text.split():
        st = tok.startswith('*'); en = tok.endswith('*') or tok.endswith('*.') or tok.endswith('*,') or tok.endswith('*?') or tok.endswith('*!')
        if st: on = True
        words.append((tok.replace('*', ''), on))
        if en: on = False
    wi = 0; _cnt = [0]
    for i, l in enumerate(lines):
        n = len(l.split()); seg = words[wi:wi + n]; wi += n
        tw = d.textlength(l, font=f); x = (W - tw) / 2; yy = y + i * lh
        for wd, g in seg:
            if upto is not None and _cnt[0] >= upto: x += d.textlength(wd + ' ', font=f); _cnt[0] += 1; continue
            _cnt[0] += 1
            d.text((x, yy), wd, font=f, fill=GOLD if g else WHITE, stroke_width=3, stroke_fill=(0, 0, 0)); x += d.textlength(wd + ' ', font=f)

def callout(img, xy, text, side=1):
    d = ImageDraw.Draw(img); x, y = xy[0] * W, xy[1] * H; f = font(38)
    tx = min(max(x + side * 170, 70), W - 170 - d.textlength(text, font=f) * (side > 0)); ty = max(260, y - 150)
    tx = max(70, min(tx, W - 160 - d.textlength(text, font=f)))
    d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=WHITE); d.line([(x, y), (tx + (0 if side > 0 else d.textlength(text, font=f)), ty + 22)], fill=WHITE, width=4)
    d.text((tx, ty), text, font=f, fill=WHITE, stroke_width=4, stroke_fill=(0, 0, 0))

def top_text(img, txt, sz=120):
    d = ImageDraw.Draw(img); f = font(sz); tw = d.textlength(txt, font=f)
    backdrop(img, (W // 2 - tw / 2 - 34, 200 - sz * .62 - 18, W // 2 + tw / 2 + 34, 200 + sz * .62 + 18)); d.text((W // 2, 200), txt, font=font(sz), fill=WHITE, anchor='mm', stroke_width=8, stroke_fill=(0, 0, 0))

def main():
    if sys.argv[1] == '--blender':  # child process: render one beat
        spec, i, n, outdir = sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
        s = json.load(open(spec)); mp = os.path.join(os.path.dirname(os.path.abspath(spec)), s['scenes_module'])
        sp = importlib.util.spec_from_file_location('scenes', mp); mod = importlib.util.module_from_spec(sp); sp.loader.exec_module(mod)
        render_beat.args = s['beats'][i].get('args', {}); s_ = s.get('samples')
        render_beat(mod, s['beats'][i]['scene'], n, outdir, os.path.join(outdir, 'anchors.json')); return
    spec_p, out = sys.argv[1], sys.argv[2]; f3 = 15
    s = json.load(open(spec_p)); B = s['beats']; work = out + '_w'; os.makedirs(work, exist_ok=True); t = 0.0
    for i, b in enumerate(B):
        b['vo'] = ensure_punct(b['vo'])
        b['dur'] = tts(b['vo'], f'{work}/vo{i}.wav', b.get('voice', s.get('voice', 'am_michael')), b.get('speed', s.get('speed', 1.12))); b['t0'] = t; t += b['dur'] + s.get('gap', .05)
    s['end_hold'] = max(.6, s.get('end_hold', .9))  # tail padding: last word never gets cut
    total = t + s['end_hold']; B[-1]['dur'] += s['end_hold']
    for i, b in enumerate(B):  # word timings from forced alignment of the VO against the script caption
        b['wt'] = align_words(f'{work}/vo{i}.wav', b['sub'].replace('*', '').split())
    for i, b in enumerate(B):
        n = int(np.ceil((b['dur'] + .1) * f3)) + 1; d_ = f'{work}/b{i}'
        have = len([x for x in os.listdir(d_) if x.startswith('f_')]) if os.path.isdir(d_) else 0
        if have >= n - 6 and os.path.exists(f'{d_}/anchors.json'): n = min(n, have)  # reuse a cached beat that is a few frames short (last frame holds)
        if not os.path.exists(f'{d_}/f_{n:04d}.png'):
            subprocess.run([sys.executable, os.path.abspath(__file__), '--blender', spec_p, str(i), str(n), d_], check=True, stdout=subprocess.DEVNULL)
        b['n'] = n; b['anch'] = json.load(open(f'{d_}/anchors.json'))
        print('rendered beat', i, n, 'frames', flush=True)
    N = int(total * FPS); k = int(total * SR); A = np.zeros(k + SR, np.float32)
    for i, b in enumerate(B): mix_place(A, sf.read(f'{work}/vo{i}.wav')[0].astype(np.float32), b['t0'])
    vo = A.copy(); rs = np.random.default_rng(2)
    def add(*xs):
        o = np.zeros(max(len(x) for x in xs), np.float32)
        for x in xs: o[:len(x)] += x
        return o
    def noise(d, v, dec): n = rs.normal(0, 1, int(d * SR)).astype(np.float32); return n * np.exp(-np.arange(len(n)) / SR * dec) * v
    SFX = {'hit': lambda: tone(50, .8, .55, 4) + tone(100, .8, .2, 6), 'whoosh': lambda: noise(.35, .05, 3) * np.sin(np.linspace(0, np.pi, int(.35 * SR))).astype(np.float32),
           'chop': lambda: add(noise(.08, .3, 50), tone(160, .12, .25, 30)), 'clink': lambda: add(tone(2400, .25, .1, 12), tone(3100, .2, .06, 14)),
           'drip': lambda: tone(900, .12, .12, 25), 'pop': lambda: tone(600, .1, .15, 30), 'thud': lambda: tone(70, .3, .4, 12),
           'stamp': lambda: add(noise(.06, .35, 60), tone(90, .25, .45, 18)), 'coins': lambda: add(*[np.pad(tone(2000 + 300 * j, .2, .07, 15), (int(j * .05 * SR), 0)) for j in range(6)]),
           'riser': lambda: (noise(1.0, .05, 0) * np.linspace(0, 1, SR)).astype(np.float32)}
    mix_place(A, SFX['hit'](), 0)
    for i, b in enumerate(B):
        if i: mix_place(A, SFX['whoosh'](), max(0, b['t0'] - .12))
        for tt, kind in b.get('sfx', []): mix_place(A, SFX[kind](), b['t0'] + tt)
    pad_t = np.arange(k) / SR  # minimal tension bed: soft low drone + pulse
    bed = (np.sin(2 * np.pi * 55 * pad_t) * .02 + np.sin(2 * np.pi * 82.4 * pad_t) * .012) * (0.6 + 0.4 * (np.sin(2 * np.pi * 2 * pad_t) > 0))
    A[:k] += (bed * s.get('bed_gain', 1.0)).astype(np.float32)
    v2, r2, mx = polish(vo[:k], A[:k] - vo[:k]); A[:k] = mx
    print('mix', mix_report(out, v2, r2, ' '.join(b['sub'].replace('*', '') for b in B)))
    cache = {}
    def frame(f):
        tt = f / FPS; i = max(j for j, b in enumerate(B) if tt >= b['t0'] or j == 0); b = B[i]; lt = max(0, tt - b['t0'])
        fi = min(b['n'], 1 + int(lt * f3)); key_ = (i, fi)
        if key_ not in cache:
            cache.clear(); cache[key_] = Image.open(f'{work}/b{i}/f_{fi:04d}.png').convert('RGB').resize((W, H), Image.BICUBIC)
        img = cache[key_].copy()
        if b.get('top'):
            tp = b['top']
            if isinstance(tp, list): v = tp[0] + (tp[1] - tp[0]) * min(1, lt / max(.5, b['dur'] * .7)); top_text(img, f"{tp[3] if len(tp) > 3 else ''}{int(round(v))}{tp[2]}", b.get('top_sz', 110))
            else: top_text(img, tp, b.get('top_sz', 110))
        for j, c in enumerate(b.get('callouts', [])):
            if lt >= c.get('at', .25 if i else 0):
                xy = b['anch'][str(fi)].get(c['anchor']);
                if xy: callout(img, xy, c['text'], c.get('side', 1 if j % 2 == 0 else -1))
        subtitle(img, b['sub'], upto=max(1, sum(1 for w in b['wt'] if w <= lt + .04)))
        if f > 0 and tt < .25: img = Image.blend(img, Image.new('RGB', (W, H), 'white'), (.25 - tt) / .25 * .35)
        return img
    encode(frame, N, A[:k], out); print('LUFS before', loudnorm(out), 'dur', round(total, 2))

if __name__ == '__main__': main()
