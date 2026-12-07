# visual-loops: hypnotic code-generated particle loops (18s, seamless)

Engine: moderngl on EGL (llvmpipe, CPU, no GPU needed), lines with additive blend + bloom, everything analytic so frame 539 -> frame 0 loops.
- `waves.py VARIANT full out.mp4 1.5 1.0` renders a variant (ocean | galaxy | aurora), ~2 s/frame, ~18 min.
- `audio2.py` writes seamless original audio beds (numpy synth, periodic, circular reverb) - no licensing risk. Uses `audio.py` helpers.
- `overlay2.py` writes the persistent hook text overlay (passes qc word-at-frame-0 + captions coverage). Uses `overlay.py`.
- `compose.sh raw.mp4 overlay.png audio.wav out.mp4` muxes, -14 LUFS, true peak < -1 dB. Re-encode crf 23 if > 50 MB (GitHub limit).
Anti-template: every new episode needs a new form (not ocean/galaxy/aurora again), palette, camera path and audio key.
Needs: pip install moderngl opencv-python-headless; apt libegl1 libegl-mesa0 libgl1-mesa-dri.
