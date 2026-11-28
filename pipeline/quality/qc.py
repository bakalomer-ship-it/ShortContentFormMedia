"""Automatic QC gate for any video, any series.
Usage: python qc.py video.mp4 --series NAME [--out report.json]
Checks hard rules (fail = do not post) and builds a contact sheet (first-second frames + timeline)
that Claude then scores with rubric.md, side by side with refs/<series>.png."""
import argparse, json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont
ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('--series', required=True); ap.add_argument('--out')
a = ap.parse_args(); V = a.video
def probe(entry):
    return subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', entry, '-show_entries', 'stream=width,height,r_frame_rate,codec_name', '-show_entries', 'format=duration', '-of', 'json', V])
info = json.loads(probe('v:0')); dur = float(info['format']['duration']); st = info['streams'][0]
has_audio = bool(json.loads(probe('a:0')).get('streams'))
def frame_at(t):
    out = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', f'{t:.3f}', '-i', V, '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'])
    import io; return Image.open(io.BytesIO(out)).convert('RGB')
f0 = frame_at(0.0); f05 = frame_at(0.5); f1 = frame_at(1.0)
arr = lambda im: np.asarray(im.resize((270, 480)), dtype=np.float32)
first_std = float(arr(f0).std()); first_mean = float(arr(f0).mean())
motion_1s = float(np.abs(arr(f1) - arr(f0)).mean())
# loudness
ld = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', V, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
lufs = None
for line in ld.splitlines()[::-1]:
    if line.strip().startswith('I:'): lufs = float(line.split()[1]); break
# silence at start
sil = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', V, '-t', '1.5', '-af', 'silencedetect=n=-40dB:d=0.6', '-f', 'null', '-'], capture_output=True, text=True).stderr
silent_open = 'silence_start: 0' in sil
checks = {
    'vertical_1080x1920': (st['width'], st['height']) == (1080, 1920),
    'duration_le_30s_hard': dur <= 30.5,
    'duration_le_20s_target': dur <= 20.5,
    'has_audio': has_audio,
    'loudness_ok(-20..-9 LUFS)': lufs is not None and -20 <= lufs <= -9,
    'no_silent_open': not silent_open,
    'frame0_not_blank(std>25)': first_std > 25,
    'motion_in_first_second(>6)': motion_1s > 6,
}
HARD = ['vertical_1080x1920', 'duration_le_30s_hard', 'has_audio', 'loudness_ok(-20..-9 LUFS)', 'no_silent_open', 'frame0_not_blank(std>25)']
hard_fail = [k for k in HARD if not checks[k]]
# contact sheet: 0, .5, 1s + 6 evenly spaced
ts = [0, .5, 1.0] + [dur * k / 7 for k in range(1, 7)]
W_, H_ = 240, 427; sheet = Image.new('RGB', (W_ * 9, H_ + 40), (0, 0, 0)); d = ImageDraw.Draw(sheet)
for i, t in enumerate(ts):
    sheet.paste(frame_at(min(t, dur - .05)).resize((W_, H_)), (i * W_, 40)); d.text((i * W_ + 8, 10), f'{t:.1f}s', fill='white')
os.makedirs('qc_out', exist_ok=True); sp = os.path.join('qc_out', os.path.basename(V) + '.sheet.png'); sheet.save(sp)
rep = dict(video=V, series=a.series, duration=round(dur, 2), lufs=lufs, first_frame_std=round(first_std, 1), motion_1s=round(motion_1s, 1),
           checks=checks, hard_fail=hard_fail, auto_pass=not hard_fail, contact_sheet=sp,
           reference=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'refs', a.series + '.png'),
           next_step='Read contact_sheet AND reference image, score with rubric.md, record with score.py')
json.dump(rep, open(a.out or os.path.join('qc_out', os.path.basename(V) + '.qc.json'), 'w'), indent=1)
print(json.dumps(rep, indent=1)); sys.exit(1 if hard_fail else 0)
