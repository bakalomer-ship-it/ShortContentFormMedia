"""Offline ASR (sherpa-onnx zipformer, model from GitHub releases in ~/.cache/asr) for two jobs:
1) align_words(wav, words): forced-alignment-style word start times for captions built from the ORIGINAL script
   (captions never come from ASR text, so %, $ and spelling survive);
2) transcribe(path): what the TTS actually said, so qc.py can catch swallowed words."""
import os, re, subprocess, difflib, numpy as np
D = os.path.expanduser('~/.cache/asr/sherpa-onnx-zipformer-small-en-2023-06-26/')
URL = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-zipformer-small-en-2023-06-26.tar.bz2'
_r = None

def _rec():
    global _r
    if _r is None:
        import sherpa_onnx
        if not os.path.exists(D + 'tokens.txt'):
            os.makedirs(os.path.dirname(D.rstrip('/')), exist_ok=True)
            subprocess.run(f'curl -sL {URL} | tar xj -C {os.path.dirname(D.rstrip("/"))}', shell=True, check=True)
        _r = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=D + 'encoder-epoch-99-avg-1.int8.onnx', decoder=D + 'decoder-epoch-99-avg-1.onnx',
                                                           joiner=D + 'joiner-epoch-99-avg-1.int8.onnx', tokens=D + 'tokens.txt', num_threads=4)
    return _r

def _audio(path, t0=None, t1=None):
    cmd = ['ffmpeg', '-v', 'error'] + (['-ss', str(t0)] if t0 else []) + (['-to', str(t1)] if t1 else []) + ['-i', path, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, np.float32)

def transcribe(path):
    """-> list of (word, start_s, end_s) in UPPERCASE."""
    a = _audio(path); words = []
    for c0 in range(0, len(a), 16000 * 25):  # 25s chunks keep the model in its comfort zone
        seg = a[c0:c0 + 16000 * 25]; r = _rec(); st = r.create_stream(); st.accept_waveform(16000, seg); r.decode_stream(st)
        toks, ts = st.result.tokens, st.result.timestamps
        for tk, t in zip(toks, ts):
            t += c0 / 16000
            if tk.startswith(' ') or not words: words.append([tk.strip(), t, t + .2])
            else: words[-1][0] += tk; words[-1][2] = t + .2
    return [tuple(w) for w in words if w[0]]

def _norm(w): return re.sub(r'[^a-z0-9]', '', w.lower())

def match(script_words, heard):
    """Fuzzy-align script words to heard words. -> list of index into heard (or None) per script word."""
    a = [_norm(w) for w in script_words]; b = [_norm(w[0]) for w in heard]; out = [None] * len(a)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size): out[blk.a + k] = blk.b + k
    for i, w in enumerate(a):  # near-misses (TTS/ASR spelling drift): accept close strings in the gap
        if out[i] is None and w:
            lo = next((out[j] for j in range(i - 1, -1, -1) if out[j] is not None), -1) + 1
            hi = next((out[j] for j in range(i + 1, len(a)) if out[j] is not None), len(b))
            best = max(range(lo, hi), key=lambda j: difflib.SequenceMatcher(None, w, b[j]).ratio(), default=None)
            if best is not None and difflib.SequenceMatcher(None, w, b[best]).ratio() >= .6: out[i] = best
    return out

_ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
_TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def _num(n):
    if n < 20: return [_ONES[n]]
    if n < 100: return [_TENS[n // 10]] + ([_ONES[n % 10]] if n % 10 else [])
    if n < 1000: return [_ONES[n // 100], 'hundred'] + (_num(n % 100) if n % 100 else [])
    if 1100 <= n <= 1999 and n % 100: return _num(n // 100) + (['oh'] if n % 100 < 10 else []) + _num(n % 100)  # years: eighteen fifty nine
    return _num(n // 1000) + ['thousand'] + (_num(n % 1000) if n % 1000 else [])

def spoken(word):
    """How the TTS says a script word, as a list of plain lowercase tokens (for alignment only)."""
    w = word.strip()
    m = re.fullmatch(r'[$]?([0-9][0-9,]*)(%|s)?[.,?!:;]*', w)
    if m:
        n = int(m.group(1).replace(',', '')); toks = _num(n) if n < 10000 else [m.group(1)]
        return toks + (['percent'] if m.group(2) == '%' else []) + (['dollars'] if w.startswith('$') else [])
    return [_norm(w)] if _norm(w) else []

def align_words(wav, words, dur=None):
    """Start time (s) for each script word inside one VO clip. Unmatched words are interpolated by character length."""
    import soundfile as sf
    dur = dur or sf.info(wav).duration
    try: heard = transcribe(wav)
    except Exception: heard = []
    toks, owner = [], []
    for i, w in enumerate(words):
        for tk in spoken(w) or ['']: toks.append(tk); owner.append(i)
    mt = match(toks, heard) if heard else [None] * len(toks)
    st = [None] * len(words)
    for k, j in enumerate(mt):
        if j is not None and st[owner[k]] is None and (k == 0 or owner[k - 1] != owner[k] or all(mt[q] is None for q in range(k) if owner[q] == owner[k])): st[owner[k]] = heard[j][1]
    if st and st[0] is None: st[0] = 0.0
    cl = np.cumsum([0] + [len(w) + 1 for w in words]); tot = cl[-1]
    for i in range(len(st)):
        if st[i] is None:
            p = max(j for j in range(i) if st[j] is not None); q = next((j for j in range(i + 1, len(st)) if st[j] is not None), None)
            tq = st[q] if q is not None else dur * .95; cq = cl[q] if q is not None else tot
            st[i] = st[p] + (tq - st[p]) * (cl[i] - cl[p]) / max(1, cq - cl[p])
    for i in range(1, len(st)): st[i] = max(st[i], st[i - 1])
    return [max(0., s - .05) for s in st]
