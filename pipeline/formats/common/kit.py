"""Shared helpers for all formats: TTS, emoji, text, encoding. 1080x1920 @30fps."""
import os, subprocess, numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont
W, H, FPS, SR = 1080, 1920, 30, 48000
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
_k = None
def font(sz): return ImageFont.truetype(FONT, sz)

def tts(text, out, voice="am_puck", speed=1.05, pitch=1.0):
    """Kokoro TTS -> 48k mono wav, trimmed. Returns duration (s)."""
    global _k
    if _k is None:
        from kokoro_onnx import Kokoro
        T = os.environ.get('TTS_DIR', os.path.expanduser('~/.cache/kokoro')) + '/'
        _k = Kokoro(T + 'kokoro.onnx', T + 'voices.bin')
    a, sr = _k.create(text, voice=voice, speed=speed, lang='en-us'); raw = out + '.raw.wav'; sf.write(raw, a, sr)
    af = f"asetrate={int(24000*pitch)},aresample=48000,atempo={1/pitch:.4f},silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', af, '-ac', '1', '-ar', str(SR), out], check=True)
    return len(sf.read(out)[0]) / SR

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

def mix_report(out, vo, rest):
    """Write <out>.mix.json with how far the voice sits above music+SFX (dB, median over voiced 0.25s windows).
    qc.py hard-fails a video whose voice margin is under 8 dB. Call with the VO stem and everything-else stem."""
    import json
    n = int(SR * .25); m = []
    for i in range(0, min(len(vo), len(rest)) - n, n):
        v = float(np.sqrt((vo[i:i+n] ** 2).mean())); r = float(np.sqrt((rest[i:i+n] ** 2).mean()))
        if v > 0.01: m.append(20 * np.log10(v / (r + 1e-5)))
    rep = dict(vo_margin_db=round(float(np.median(m)), 1) if m else None, vo_margin_p10=round(float(np.percentile(m, 10)), 1) if m else None)
    json.dump(rep, open(out + '.mix.json', 'w')); return rep
