"""Automatic QC gate for any video, any series.
Usage: python qc.py video.mp4 --series NAME [--out report.json]
Checks hard rules (fail = do not post): format, opening (word on screen at frame 0 + motion in 1st second), captions coverage (OCR), sound mix (LUFS, true peak, silence gaps, voice >= 8 dB over music) and builds a contact sheet (first-second frames + timeline)
that Claude then scores with rubric.md, side by side with refs/<series>.png."""
import argparse, json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont
ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('--series', required=True); ap.add_argument('--out'); ap.add_argument('--allow-long', action='store_true'); ap.add_argument('--script', help='original script text or a path to it (else taken from the .mix.json sidecar)')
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
# --- opening: on-screen word at frame 0 (OCR) + motion inside the first second (Omer, 2026-11-29) ---
try:
    from rapidocr_onnxruntime import RapidOCR
    _ocr = RapidOCR()
except Exception:
    _ocr = None
def ocr(im):
    """Return list of (text, box_height_px_at_1080w) for confident words."""
    if _ocr is None: return None
    sm = im.resize((540, 960)); r, _ = _ocr(np.asarray(sm))
    out = []
    for box, txt, conf in (r or []):
        if float(conf) >= .5 and sum(ch.isalnum() for ch in txt) >= 3:
            ys = [p[1] for p in box]; out.append((txt, (max(ys) - min(ys)) * 2))
    return out
w0 = ocr(f0)
frame0_words = [t for t, _ in (w0 or [])]; frame0_word_px = max([h for _, h in (w0 or [])], default=0)
# motion must run through the first second, not just one flash: >=4 of 5 consecutive 0.2s steps move
_fr = [arr(f0)] + [arr(frame_at(t)) for t in (.2, .4, .6, .8, 1.0)]
steps = [float(np.abs(b - a).mean()) for a, b in zip(_fr[:-1], _fr[1:])]
moving_steps = sum(x > 1.5 for x in steps)
# --- captions: readable text on most of the video ---
cap_ts = [dur * (k + .5) / 8 for k in range(8)]
cap_hits = [bool(ocr(frame_at(t))) for t in cap_ts] if _ocr else []
caption_cov = sum(cap_hits) / len(cap_hits) if cap_hits else None
# --- sound mix: true peak, mid-video silence, voice over music ---
tp = None
ldp = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', V, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
for line in ldp.splitlines()[::-1]:
    if line.strip().startswith('Peak:'): tp = float(line.split()[1]); break
sd = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', V, '-af', 'silencedetect=n=-35dB:d=1.0', '-f', 'null', '-'], capture_output=True, text=True).stderr
mid_sil = [float(l.split('silence_start:')[1]) for l in sd.splitlines() if 'silence_start:' in l]
mid_sil = [x for x in mid_sil if x < dur - 2.5]
mixp = [V + '.mix.json', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mix', os.path.splitext(os.path.basename(V))[0] + '.json')]
mix = next((json.load(open(m)) for m in mixp if os.path.exists(m)), None)
vo_margin = mix.get('vo_margin_db') if mix else None
# --- TTS / ending checks (Omer 2026-12-01): every script word actually voiced, last word not cut, >=0.4s tail ---
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'formats', 'common'))
script = a.script and (open(a.script).read() if os.path.exists(a.script) else a.script) or (mix or {}).get('script')
heard, recall, missing, last_ok, tail = [], None, [], None, None
try:
    import asr, re as _re
    heard = asr.transcribe(V)
    if script:
        from kit import normalize
        sw = [w for w in _re.sub(r'[^\w\s\'-]', ' ', normalize(script)).split() if _re.sub(r'\W', '', w)]
        m = asr.match(sw, heard); recall = round(sum(x is not None for x in m) / max(1, len(sw)), 2)
        missing = [w for w, x in zip(sw, m) if x is None]; last_ok = any(x is not None for x in m[-3:])
    if mix and mix.get('vo_end_s') is not None: tail = round(mix['audio_len_s'] - mix['vo_end_s'], 2)
    elif heard: tail = round(dur - (heard[-1][1] + .35), 2)
except Exception as e:
    print('ASR unavailable:', e, file=sys.stderr)
checks = {
    'vertical_1080x1920': (st['width'], st['height']) == (1080, 1920),
    'duration_le_30s_hard': dur <= 30.5,
    'duration_le_20s_target': dur <= 20.5,
    'has_audio': has_audio,
    'frame0_not_blank(std>25)': first_std > 25,
    'open_motion_through_first_second(4/5 steps)': moving_steps >= 4,
    'open_word_on_screen_at_frame0': bool(frame0_words),
    'open_word_big(>=55px)': frame0_word_px >= 55,
    'captions_on_75pct_of_video': caption_cov is not None and caption_cov >= .75,
    'loudness_ok(-16..-12 LUFS)': lufs is not None and -16 <= lufs <= -12,
    'true_peak_le_-1dB': tp is not None and tp <= -1.0,
    'no_silent_open': not silent_open,
    'no_silence_gap_mid_video(>=1s)': not mid_sil,
    'voice_over_music(>=8dB)': vo_margin is None or vo_margin >= 8,
    'script_words_voiced(asr>=70%)': recall is None or recall >= .7,
    'last_sentence_not_cut': last_ok is None or last_ok,
    'tail_padding(>=0.4s)': tail is None or tail >= .4,
}
# <=20s is a HARD gate for Shorts (Omer's rule; enforced 2026-11-30 after a 28s Petty Court slipped through).
# Only an explicit length A/B test may pass --allow-long (e.g. actually-happened emu-war-60s).
HARD = [k for k in checks if k != 'duration_le_30s_hard' and not (a.allow_long and k == 'duration_le_20s_target')]
hard_fail = [k for k in HARD if not checks[k]]
warnings = [] if vo_margin is not None else ['voice margin not measured (no .mix.json from generator): judge VO clarity by ear in rubric']
if _ocr is None: warnings.append('OCR unavailable: pip install rapidocr-onnxruntime')
if script is None: warnings.append('no script given: word-voiced check skipped (pass --script or write it into the mix sidecar)')
if missing: warnings.append('ASR did not hear (check by ear, ASR is small and can mishear): ' + ' '.join(missing[:20]))
# contact sheet: 0, .5, 1s + 6 evenly spaced
ts = [0, .5, 1.0] + [dur * k / 7 for k in range(1, 7)]
W_, H_ = 240, 427; sheet = Image.new('RGB', (W_ * 9, H_ + 40), (0, 0, 0)); d = ImageDraw.Draw(sheet)
for i, t in enumerate(ts):
    sheet.paste(frame_at(min(t, dur - .05)).resize((W_, H_)), (i * W_, 40)); d.text((i * W_ + 8, 10), f'{t:.1f}s', fill='white')
os.makedirs('qc_out', exist_ok=True); sp = os.path.join('qc_out', os.path.basename(V) + '.sheet.png'); sheet.save(sp)
rep = dict(video=V, series=a.series, duration=round(dur, 2), lufs=lufs, first_frame_std=round(first_std, 1), motion_1s=round(motion_1s, 1), motion_steps=[round(x, 1) for x in steps], frame0_words=frame0_words, frame0_word_px=round(frame0_word_px), caption_coverage=caption_cov, true_peak=tp, mid_silences=mid_sil, vo_margin_db=vo_margin, asr_recall=recall, tail_s=tail, heard=' '.join(w[0] for w in heard)[:600], warnings=warnings,
           checks=checks, hard_fail=hard_fail, auto_pass=not hard_fail, contact_sheet=sp,
           reference=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'refs', a.series + '.png'),
           next_step='Read contact_sheet AND reference image, score with rubric.md, record with score.py')
json.dump(rep, open(a.out or os.path.join('qc_out', os.path.basename(V) + '.qc.json'), 'w'), indent=1)
print(json.dumps(rep, indent=1)); sys.exit(1 if hard_fail else 0)
