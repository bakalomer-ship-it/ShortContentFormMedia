# Quality rubric (every video, every series)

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
