# Actually Happened (format)

Narrated absurd true-history stories in a toy-like 3D cartoon world. Rendered fully in code: three.js scene drawn headless in Playwright Chromium, Kokoro TTS narrator (am_michael), synthesized original music + SFX, word-by-word captions. No AI video model, no third-party assets.

## Make an episode
1. `../../petty-court/setup.sh` once per container (Kokoro models).
2. Script: `scripts/<name>.json` with `lines` (one sentence each), `beats` (shot name -> line index), `speed`, `facts` (verified source). Formula: absurd hook line at frame 0 -> 2-4 escalation beats -> mechanism -> one-line ironic payoff. <=20s target (~60 words at speed 1.33).
3. Shots: `ep/<story>.js` builds the world + cast from `engine/lib.js` (human, emu, truck, lewisGun, crate, house, tree, wheatField, pond, Puffs, camAt, captions, stamp) and registers `shot(beat, light, fn)` per beat. Copy `ep/emu.js` as the template; a beat missing from the script is skipped automatically.
4. Stills for QC: `node render.cjs <ep> tl_<name>.json stills:/tmp/st 0.2 3 8 ...` (after `python3 vo.py <name> && python3 timeline.py <name>`).
5. Full video: `./make.sh <ep> <name> out.mp4` (~0.35 s/frame on the cloud container, so 20s ≈ 4 min).

## Rules
- Frame 0 must already be loud: action on screen (here: dust explosions + MG fire) and the hook line starting at 0.05s.
- Facts must be real and sourced in the script JSON. Keep it 13+ clean: no blood, cartoon only.
- Vary per episode (anti-template): new world/props, palette (LIGHTS presets or new), characters, music key/tempo.
