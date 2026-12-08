"""Shared helpers for all formats: TTS, emoji, text, encoding. 1080x1920 @30fps."""
import os, subprocess, numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont
W, H, FPS, SR = 1080, 1920, 30, 48000
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
_k = None
def font(sz): return ImageFont.truetype(FONT, sz)

_LET = dict(A='Ay', B='Bee', C='See', D='Dee', E='Ee', F='Eff', G='Gee', H='Aitch', J='Jay', K='Kay', X='Ex', Y='Why', Z='Zee')
def normalize(text):
    """Spoken form of a script line, ONLY for TTS (captions keep the original text).
    Fixes: standalone option letters ('A or B' was swallowed), %, $, &, #N, degrees, vs, x-multipliers."""
    import re
    L = lambda m: _LET.get(m.group(0), m.group(0))
    t = re.sub(r'\b([A-HJ-Z])\s+(or|and|vs\.?|versus)\s+([A-HJ-Z])\b', lambda m: f"{_LET.get(m.group(1), m.group(1))} {m.group(2)} {_LET.get(m.group(3), m.group(3))}", text)
    t = re.sub(r'(?i)\b(option|plan|button|door|choice|team|side|box|answer|card|exhibit|room|line)\s+([A-HJ-Z])\b', lambda m: f"{m.group(1)} {_LET.get(m.group(2), m.group(2))}", t)
    t = re.sub(r'\b([A-HJ-Z])([?!.,])(\s|$)', lambda m: f"{_LET.get(m.group(1), m.group(1))}{m.group(2)}{m.group(3)}", t) if re.search(r'\b[A-HJ-Z]\s+(or|and)\b', text) else t
    t = re.sub(r'\$\s?(\d[\d,]*(?:\.\d+)?)\s*(thousand|million|billion|trillion|k|m|bn)?\b', lambda m: f"{m.group(1)} {({'k': 'thousand', 'm': 'million', 'bn': 'billion'}.get((m.group(2) or '').lower(), m.group(2) or '')).strip()} dollars".replace('  ', ' '), t)
    t = re.sub(r'(\d)\s?%', r'\1 percent', t).replace('%', ' percent')
    def _yr(m):
        n = int(m.group(1)); o = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
        tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
        two = lambda k: o[k] if k < 20 else tens[k // 10] + ('-' + o[k % 10] if k % 10 else '')
        hi, lo = divmod(n, 100); return two(hi) + (' hundred' if lo == 0 else (' oh ' + o[lo] if lo < 10 else ' ' + two(lo)))
    t = re.sub(r'(?<![\d,.$])\b(1[1-9]\d\d)\b(?!\d|,\d|\s*(?:%|percent|people|soldiers|men|dollars|miles|bullets|emus))', _yr, t)  # years are said 'eighteen fifty-nine'
    t = re.sub(r'#(\d+)', r'number \1', t); t = t.replace('&', ' and ').replace('°', ' degrees')
    t = re.sub(r'\bvs\.?\b', 'versus', t); t = re.sub(r'(?<![\w])[x×](\d)', r'times \1', t); t = re.sub(r'(\d)[x×]\b', r'\1 times', t)
    return re.sub(r'\s+', ' ', t).strip()

def tts(text, out, voice="am_puck", speed=1.05, pitch=1.0):
    """Kokoro TTS -> 48k mono wav, trimmed gently (no clipped syllable edges). Text is normalize()d first. Returns duration (s)."""
    global _k
    if _k is None:
        from kokoro_onnx import Kokoro
        T = os.environ.get('TTS_DIR', os.path.expanduser('~/.cache/kokoro')) + '/'
        _k = Kokoro(T + 'kokoro.onnx', T + 'voices.bin')
    a, sr = _k.create(normalize(text), voice=voice, speed=speed, lang='en-us'); raw = out + '.raw.wav'; sf.write(raw, a, sr)
    af = (f"asetrate={int(24000*pitch)},aresample=48000,atempo={1/pitch:.4f},silenceremove=start_periods=1:start_threshold=-55dB,"
          "areverse,silenceremove=start_periods=1:start_threshold=-55dB,areverse,adelay=30,apad=pad_dur=0.12,afade=t=in:d=0.01")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', af, '-ac', '1', '-ar', str(SR), out], check=True)
    return len(sf.read(out)[0]) / SR

def compress_vo(vo):
    """Light compression on the voice track (3:1 above -20 dBFS, fast attack) so character switches sound produced, not raw."""
    import tempfile
    d = tempfile.mkdtemp(); i, o = d + '/i.wav', d + '/o.wav'; sf.write(i, vo.astype(np.float32), SR)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', i, '-af', 'acompressor=threshold=0.1:ratio=3:attack=5:release=90:makeup=1.6:knee=4', o], check=True)
    y = sf.read(o)[0].astype(np.float32); return np.pad(y, (0, max(0, len(vo) - len(y))))[:len(vo)]

def duck(rest, vo, depth_db=7, attack=.04, release=.35):
    """Sidechain auto-ducking: lower music/SFX bed while the voice is talking."""
    win = int(.03 * SR); env = np.sqrt(np.convolve(vo.astype(np.float64) ** 2, np.ones(win) / win, 'same'))
    on = (env > 10 ** (-38 / 20)).astype(np.float64); g = np.empty_like(on); a_c, r_c = 1 / (attack * SR), 1 / (release * SR); v = 0.
    for k in range(0, len(on), 240):  # 5ms control rate
        tgt = on[k:k + 240].max(); v += (tgt - v) * min(1, (a_c if tgt > v else r_c) * 240); g[k:k + 240] = v
    return (rest * (1 - g * (1 - 10 ** (-depth_db / 20)))).astype(np.float32)

def ensure_punct(line):
    """Every script line ends in full punctuation (clean TTS cadence, no trailing-off last word)."""
    line = line.rstrip(); return line if line[-1:] in '.!?…"\'' else line + '.'

def backdrop(img, box, radius=28, blur=18, dark=.45):
    """No-text-overlap rule: any hook/CTA/caption sits on its own blurred + darkened panel, never straight on the content."""
    from PIL import ImageFilter
    x0, y0, x1, y1 = [int(round(v)) for v in box]; x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(img.width, x1), min(img.height, y1)
    reg = img.crop((x0, y0, x1, y1)).filter(ImageFilter.GaussianBlur(blur)); reg = Image.eval(reg, lambda v: int(v * (1 - dark)))
    m = Image.new('L', reg.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, reg.width - 1, reg.height - 1], radius, fill=255); img.paste(reg, (x0, y0), m)

def sfx(name, sr=None):
    """Synthesised sound effects for sound-words: never let the TTS *read* a sound ('Squawk', 'Achoo', 'Woof'). Play this instead."""
    sr = sr or SR; rs = np.random.default_rng(7)
    def call(f0, f1, d, harm=(1, 2, 3), v=.25):
        t = np.arange(int(d * sr)) / sr; f = np.linspace(f0, f1, len(t)) * (1 + .03 * np.sin(2 * np.pi * 28 * t))
        ph = 2 * np.pi * np.cumsum(f) / sr; y = sum(np.sin(h * ph) / h for h in harm) + rs.normal(0, .15, len(t))
        return (y * np.sin(np.linspace(0, np.pi, len(t))) ** .6 * v).astype(np.float32)
    cat = lambda *xs: np.concatenate(xs).astype(np.float32); gap = lambda d: np.zeros(int(d * sr), np.float32)
    if name in ('seagull', 'squawk', 'gull'): return cat(call(1900, 1300, .28), gap(.05), call(2000, 1250, .22), gap(.05), call(2100, 1200, .3))
    if name in ('sneeze', 'achoo'): return cat(call(300, 500, .25, (1, 2), .12), (rs.normal(0, 1, int(.35 * sr)) * np.exp(-np.arange(int(.35 * sr)) / sr * 9) * .4).astype(np.float32))
    if name in ('bark', 'woof'): return cat(call(500, 350, .14, (1, 2, 3, 4), .35), gap(.08), call(520, 330, .16, (1, 2, 3, 4), .35))
    if name in ('meow', 'cat'): return cat(call(520, 820, .18, (1, 2, 3), .28), call(820, 430, .38, (1, 2, 3), .28))
    if name in ('honk', 'horn'): return call(420, 400, .5, (1, 2, 3, 4, 5), .25)
    if name in ('ding', 'bell'): return tone(1320, 1.0, .3, 4) + tone(2640, 1.0, .1, 6)
    raise KeyError(name)

def polish(vo, rest):
    """Standard voice chain for every format: compress voice, duck the bed under it. Returns (vo, rest, mix)."""
    v = compress_vo(vo); r = duck(rest, v); return v, r, v + r

_emo = {}
def emoji(ch, size):
    """Render a color emoji as RGBA image of given size."""
    key = (ch, size)
    if key not in _emo:
        f = ImageFont.truetype(EMOJI, 109)
        im = Image.new("RGBA", (160, 160), (0, 0, 0, 0)); ImageDraw.Draw(im).text((80, 80), ch, font=f, embedded_color=True, anchor="mm")
        bb = im.getbbox() or (0, 0, 160, 160); im = im.crop(bb)
        s = size / max(im.size); _emo[key] = im.resize((max(1, int(im.width*s)), max(1, int(im.height*s))), Image.LANCZOS)
    return _emo[key]

def wrap(d, text, f, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def text_block(d, cx, cy, text, sz, fill="white", stroke=0, sfill="black", maxw=W-120, gap=1.1):
    f = font(sz); lines = wrap(d, text, f, maxw)
    while len(lines) > 4 and sz > 40:
        sz -= 6; f = font(sz); lines = wrap(d, text, f, maxw)
    lh = sz * gap; y0 = cy - lh * (len(lines) - 1) / 2
    for i, l in enumerate(lines):
        d.text((cx, y0 + i * lh), l, font=f, fill=fill, anchor="mm", stroke_width=stroke, stroke_fill=sfill)

def tone(freq, dur, vol=0.2, decay=8):
    t = np.arange(int(dur * SR)) / SR
    return (np.sin(2*np.pi*freq*t) * np.exp(-t*decay) * vol).astype(np.float32)

def mix_place(buf, clip, t):
    i = int(t * SR); j = min(len(buf), i + len(clip)); buf[i:j] += clip[:j-i]

def encode(frame_fn, nframes, audio, out):
    sf.write(out + '.wav', np.clip(audio, -1, 1).astype(np.float32), SR)
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-i", out + '.wav', "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
                          "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for i in range(nframes):
        p.stdin.write(frame_fn(i).convert("RGB").tobytes())
    p.stdin.close(); p.wait(); os.remove(out + '.wav')

def loudnorm(path, target=-14.0, _second=False):
    """Normalize integrated loudness to ~-14 LUFS (Shorts standard) in place. Call after encode()."""
    import re, shutil
    m = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = [float(l.split()[1]) for l in m.splitlines() if l.strip().startswith('I:')][-1]
    tmp = path + '.norm.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-c:v', 'copy', '-af', f'volume={target - I:.2f}dB,alimiter=limit=0.75:level=false',
                    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', tmp], check=True)
    shutil.move(tmp, path)
    if not _second:  # limiter can pull loudness down; one corrective pass
        m2 = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
        I2 = [float(l.split()[1]) for l in m2.splitlines() if l.strip().startswith('I:')][-1]
        if abs(I2 - target) > .8: loudnorm(path, target, _second=True)
        m3 = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
        tp = [float(l.split()[1]) for l in m3.splitlines() if l.strip().startswith('Peak:')]
        if tp and tp[-1] > -1.3:  # AAC/intersample overshoot: true-peak-aware loudnorm as a safety pass
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-c:v', 'copy', '-af', f'loudnorm=I={target - .5}:TP=-2.0:LRA=11',
                            '-ar', '48000', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', tmp], check=True)
            shutil.move(tmp, path)
    return I

def mix_report(out, vo, rest, script=None):
    """Write <out>.mix.json with how far the voice sits above music+SFX (dB, median over voiced 0.25s windows).
    qc.py hard-fails a video whose voice margin is under 8 dB. Call with the VO stem and everything-else stem."""
    import json
    n = int(SR * .25); m = []
    for i in range(0, min(len(vo), len(rest)) - n, n):
        v = float(np.sqrt((vo[i:i+n] ** 2).mean())); r = float(np.sqrt((rest[i:i+n] ** 2).mean()))
        if v > 0.01: m.append(20 * np.log10(v / (r + 1e-5)))
    rep = dict(vo_margin_db=round(float(np.median(m)), 1) if m else None, vo_margin_p10=round(float(np.percentile(m, 10)), 1) if m else None)
    loud = np.nonzero(np.abs(vo) > 10 ** (-45 / 20))[0]
    rep['vo_end_s'] = round(float(loud[-1]) / SR, 2) if len(loud) else None; rep['audio_len_s'] = round(len(vo) / SR, 2)
    if script: rep['script'] = script
    json.dump(rep, open(out + '.mix.json', 'w')); return rep
