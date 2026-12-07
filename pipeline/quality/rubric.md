# Quality rubric (every video, every series)

## Hard gates in qc.py (Omer, 2026-11-29): a failure is fixed and re-rendered before scheduling, never posted
- **Opening:** a readable word on screen at frame 0 (OCR, text height >=55px), and motion through the whole first second (>=4 of 5 0.2s steps move). A single flash or shake at t=0 is not enough: use a push-in, a pulse, a bob or animated elements.
- **Captions:** readable on-screen text in >=75% of the video (OCR on 8 samples).
- **Sound:** -16..-12 LUFS, true peak <= -1 dBTP, no silence gap of 1s or more before the last 2.5s, voice >= 8 dB above music+SFX (generators write `<out>.mix.json` via kit.mix_report; copy it to quality/mix/<id>.json).
- Format: 1080x1920, <=30s (the target is 20s; the Emu War 60s A/B is the one approved exception), has audio, frame 0 not blank.

Run `python pipeline/quality/qc.py VIDEO --series SERIES`. Any **hard fail = not posted** (fix and re-render).
Then Read the contact sheet and `refs/<series>.png` side by side and score 1-5:

| # | Criterion | 5 looks like | Below 3 = fail |
|---|-----------|--------------|----------------|
| 1 | **Hook (0-1s)** | Something big already on screen at frame 0 + curiosity line you have to hear the end of | Title card, blank, slow fade, or no reason to stay |
| 2 | **Pacing** | New visual beat every 1-2s, no dead air, payoff lands before viewer gets bored | Static stretches >3s, slow VO, long outro |
| 3 | **Captions / text** | Big, high-contrast, inside safe area (not under the UI at bottom 300px / right 150px), no overflow or tofu boxes | Text cut off, overlapping, unreadable, broken glyphs |
| 4 | **Sound** | Clear VO, punchy SFX on beats, hit on frame 0, consistent level | Clipping, mumbled TTS, silence, music drowns voice |
| 5 | **Payoff / CTA** | Clear ending that sparks comments (vote, pick, answer) | Ends abruptly or with no reason to comment |
| 6 | **Originality vs reference** | Clearly a new episode: different topic, look, hook from the reference and the last 5 in this series | Looks like a copy of the reference or recent episode (template risk) |

**Pass bar:** every criterion >= 3 AND average >= 3.8 AND not worse than the series reference on Hook.
Fail -> fix the specific issue and re-render (max 2 retries); still failing -> do not post, use a different format for that slot, and mention it in the daily report.
A new episode that scores **higher** than the reference on average becomes the new reference (`score.py --promote`).

Record every score: `python pipeline/quality/score.py VIDEO_ID --series S --hook 4 --pacing 4 --captions 5 --sound 4 --payoff 4 --originality 4 [--promote] [--note "..."]`

## Added 2026-12-01 (Omer): also fail the video (fix before posting) if
- text on screen promises something the visuals do not do (title says 2 seconds, timer counts 3);
- a question/choice video shows all the text at once instead of revealing it with the narration;
- a hook/CTA sits directly on busy content without a blurred/dark backdrop;
- the TTS reads a sound-word instead of a real SFX, or the last sentence is cut off (qc.py also gates this).

## Added 2026-12-07 (from Studio data)
- **Hook score 4+ requires** the frame-0 text/VO to name a concrete, visual, absurd thing or grievance (not a setup, not a question, not "did you know"). Hook 3 = setup-first opening; Hook below 3 = question or explainer opening. Videos with Hook < 4 are not posted in the 23:00 slot.
- **Series follow line:** Actually Happened and Petty Court episodes score Payoff 4+ only with a closing line that gives a reason to follow the series.
