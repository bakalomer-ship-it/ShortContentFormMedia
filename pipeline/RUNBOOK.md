# Daily production run (Claude)

Runs once a day ~10:45 Israel time. Owner approved fully autonomous posting (2026-11-28): no per-post approval.

## 1. Setup (each fresh container)
```
cd pipeline/petty-court && ./setup.sh      # pip deps + Kokoro TTS models from GitHub releases (~350MB)
```

## Strategy (read state.json "strategy" first)
Format experiment: 2 videos/day (23:00 + 03:00 Israel), 2 DIFFERENT formats, max 1 per format per day. Rotate which format gets which slot.
**Anti-template rule**: YouTube demonetizes repetitive template channels. Vary theme, colors, characters, voice, structure and hook style every episode, even within a format.
**Content rules** (state.json strategy.content_rules): curiosity topics, curiosity-gap hook line, 3+ drafts per script (never one-shot), curiosity-gap titles + SEO descriptions, and ALWAYS isAiGeneratedContent=true (YouTube).
**Shorts rules** (state.json strategy.shorts_rules): <=20s, no hashtags in titles, ~3 hashtags in description, tags 3-4 post-specific + 3-4 niche + 3-4 broad. Never delete or re-upload published Shorts; low performers stay up as data.
**HOOK RULE: the first second must be explosive** — content on screen at frame 0, shaking banner, flash + bass hit. No title cards, no fade-ins, no slow intros.
Every run, if fewer than ~8 formats are live, build one new format generator from state.json "ideas-to-build" (in pipeline/formats/<name>/, using common/kit.py), QC it, and put it in rotation.

## History episodes (Omer, 2026-11-30)
The chalkboard style (hist01 Cleopatra) is retired. History episodes must look like Omer's earlier Colosseum and Da Vinci Shorts: characters and animation, with on-screen motion that matches what the narration is saying at that moment. Build them with the actually-happened engine or another character-animated generator, never static diagrams. Follow `pipeline/formats/history-3d/SPEC.md` (Omer's spec: minimal toy-like 3D in Blender, 50-60s so run qc.py with `--allow-long`, native 9:16 framing, and deliver the timed script + storyboard table + Blender notes to Omer with each episode).

## Shorts length is a hard gate (2026-11-30)
qc.py fails anything over 20s. Only an explicit length A/B test may pass `--allow-long`.

## Week plan
Follow state.json `week_plan` (category x format x visual style per slot). Categories: humor, explainer (incl. Claude/AI), history, engagement. Visual styles from `styles` (Blender Cycles CPU works for 3D; Eevee does not). Build 2+ new formats per run when the next 48h needs them. After the week, the Friday report compares categories, formats and styles.

**Browser hygiene:** when using the built-in browser on Omer's computer (YouTube Studio, watching references), pause media and close every tab you opened before finishing.

## Celebrity commentary guardrails (format "celebrity-commentary")
Only real events from the last 7 days, verified via WebSearch in 2+ reliable sources (links saved in the spec). Opinion framing, no invented quotes/facts. NO likeness of real people (no photos, AI faces, caricatures, voice clones). No copyrighted clips/logos/music. Critique the action, never the person; skip legal/health/tragedy topics.

## Quality gate (mandatory for EVERY video, every series — no human review)
1. **Idea bank** before writing: `python pipeline/quality/ideas.py check --series S --topic "..." --hook "..." --opening "..."`. BLOCKED -> pick another idea. After posting: `ideas.py add ... --id ID`.
2. Render, then `kit.loudnorm()` (~-14 LUFS; formats do it automatically).
3. **Auto QC**: `python pipeline/quality/qc.py VIDEO --series S` — any hard fail = not posted.
4. **Rubric**: Read the contact sheet + `pipeline/quality/refs/<series>.png`, score with `pipeline/quality/rubric.md`, record with `score.py` (pass bar: all >=3, avg >=3.8, hook not below reference). Fail -> fix + re-render (max 2), else use another format for the slot and say so in the report.
5. Better than the reference -> it becomes the new reference automatically. A brand-new series' first passing episode becomes its reference.

## 2. Produce videos for the next open slots (Petty Court steps below; other formats: write a spec JSON, run the generator, QC stills)
Slots (Asia/Jerusalem): 23:00 and 03:00 (next day). Check `state.json` "scheduled" and Metricool `getScheduledPosts` so no slot is double-booked.

For each new episode N (`state.json` next_episode):
1. Pick a fresh teen-life case (objects vs. a petty crime: school, phones, gaming, food, siblings). Not in cases_done. Audience 13+, keep jokes clean.
2. Add sprites for defendant, witness and exhibit to `sprites3.py` (same PIL style as existing ones).
3. Add an `EPISODES[N]` spec to `episodes.py` (same 9-beat template: 8 lines, crowd beat at index 4, last line ends with "Court is" for the gavel). Advance the sock running gag in custody_text + last line.
4. Render in a scratch dir with copies of the .py files:
   `python3 vo_ep.py N && python3 engine.py N epNN.mp4 3 12 20` (extra args dump stills at those seconds).
5. QC: look at the stills (Read the PNGs). Text must fit on screen, characters visible. Keep lines short; render, then speed 1.1x (setpts/atempo) and kit.loudnorm so the episode is <=20s.
6. Copy to `media/petty-court/epNN.mp4`, commit + push to main.
7. `createScheduledPost` with media `https://raw.githubusercontent.com/bakalomer-ship-it/shortcontentformmedia/main/media/petty-court/epNN.mp4`, providers youtube ONLY (Instagram dropped 2026-11-29), youtubeData {type: short, privacy public, madeForKids false, isAiGeneratedContent true, category COMEDY, title "The People vs. The X <emoji> <curiosity phrase>" (NO hashtags)}, firstCommentText "Guilty or not guilty? 👇", text = description in the descriptions.md style.
8. Metricool copies media to its own storage at schedule time (verified: media URL becomes static.metricool.com). Still, to be safe, only `git rm` mp4s whose post has ACTUALLY PUBLISHED (status published in Metricool), never ones still pending.
9. Update `state.json` (next_episode, cases_done, scheduled, running_gag) and commit.

## 3. Report
**Main KPI: stayed-to-watch %** (<35% fix hook, 45%+ promising). See state.json "kpi" for data sources: Metricool per-video YouTube data was empty on day 1 (retry each run), YouTube Studio via the built-in browser on Omer's computer as fallback when reachable. Never invent numbers; say which data was unavailable.

Pull YouTube analytics (Metricool channel-level + YouTube Studio per-video) for posts in the last 24h and since launch: views, likes, comments, shares, avg view %, follower change. Short daily summary in Hebrew in the project thread: top/bottom post and one change to try. On Fridays: deeper weekly report (which case types and slots win) and adjust the next week's case choices.

## Failure rule
If a render or schedule fails, still fill the slots with what works, and tell Omer clearly what failed. Never schedule a video that failed QC.

## Pull requests to this repo
Merge them yourself, no need to ask Omer (Omer, 2026-11-29). gh GraphQL is blocked, use REST:
`gh api -X PUT repos/bakalomer-ship-it/ShortContentFormMedia/pulls/<N>/merge -f merge_method=squash`

## Friday weekly report: extra sections (Omer, 2026-11-29)
- Viewer country breakdown from YouTube Studio (Audience > Top geographies): what share is US? Goal: reach US viewers.
- Slot comparison: 23:00 vs 03:00 Israel time (views, stayed-to-watch %, avg view %), with a keep/move recommendation.
- Channel country setting stays Israel (do not change it).

## Quality gates tightened (Omer, 2026-11-29)
qc.py hard gates now cover the opening (word at frame 0 + motion through the first second), captions (OCR coverage), and the sound mix. See quality/rubric.md. Every new generator must call kit.mix_report and give its opening continuous motion. Videos already in the queue are re-checked with the same gates before they post.

## Skills every video goes through (Omer approved, 2026-11-30)
Load each with the Skill tool at the step below. They guide the work; they do not replace the quality gate (qc.py + rubric still decide).
1. **Idea:** `social-media-skills:viral-reverse-engineering`: once per run, study 1-2 successful Shorts in the slot's category and note the pattern you borrow (hook type, pacing, payoff). Never copy content.
2. **Script:** `social-media-skills:short-form-video-script` for the 3+ drafts, then `social-media-skills:hook-writer` for the first line + frame-0 word.
3. **Packaging + retention:** `social-media-skills:youtube-shorts` for title, description, tags, loop/payoff and retention checks.
4. **Voice:** `social-media-skills:ai-voiceover` to pick the Kokoro voice, pace and delivery per format (write for the ear).
5. **Sound:** `social-media-skills:ai-music-and-sound` for the SFX/music bed. Only self-generated or licensed-safe audio; never trending or copyrighted music.
6. **3D formats (science, history-3d, clay/lego/PS2):** `anthropic-skills:3d-engineering-animation-guide` for scene, camera and animation choices before writing the scenes module.
Record in the episode spec JSON which skills were used (`"skills": [...]`) and one line on what each changed.

## Data rules from the 2026-12-07 analytics pull (override the format-experiment rules above where they differ)
Source: 26 Shorts, YouTube Studio lifetime stats (project memory youtube-analytics-baseline). Every Short gets a ~1K feed test; under ~25% stayed it is cut early, 35%+ all land near 1.2K, nothing broke out yet.
1. **Slot mix (3/day):** 23:00 = Actually Happened (main direction). 03:00 and 07:00 rotate Petty Court, text story, and a side test (Salt-vs-Pepper style duo or Would You Rather). No new format builds until the next analytics pull says the core is stuck; the "<8 formats live" rule is paused.
2. **Paused / dropped:** visual loops and 50s+ history-3D paused; marble race, chalkboard, science explainers and AI-about-itself dropped. Do not schedule them.
3. **Hook = the absurd image or the grievance itself at frame 0.** Winners: "a whole city couldn't stop dancing", "army lost to birds", "charger promised 100%, delivered 12%", pizza guy's texts. Losers opened on setup or a question (roommate "how far on empty", the sock). Write 3 hook lines per video and pick the one that names the most concrete, visual, absurd thing in under 8 words.
4. **Length:** <=20s stays default. Actually Happened may test one 30-45s cut a week, only of a story whose 20s version already did 45%+ stayed (Emu 60s did 59%; the new 54s Tulip never got pushed).
5. **Subscribers (7 from 21.9K views):** end every Actually Happened / Petty Court episode with a series tag line and a reason to follow ("Next case: ..." / "Tomorrow: another thing that actually happened"). Keep it inside the 0.5s tail rule.
6. **Feedback loop:** each daily report lists every Short that is 48h+ old with views and stayed %. Anything under 30% stayed = that format's next episode must change hook type. Repeat the full Studio pull weekly (Friday).

## Hard production constraints (Omer, 2026-12-01, from outside feedback on published videos). Apply to EVERY format.
Scripting:
1. Every script line ends in full punctuation (`kit.ensure_punct` enforces it). Never end on a dangling phrase ("Court is..."): finish the sentence.
2. Sound-words are never read by the TTS ("Squawk", "Achoo", "Woof"): use a real SFX (`kit.sfx('seagull'|'sneeze'|'bark'|'honk'|'ding')`; textstory msg `"sfx": "seagull"`).
3. On-screen claims match the visuals exactly: if the title/hook says "2 seconds", the timer is 2 seconds; numbers on screen = numbers said.
4. Question/trivia/choice videos reveal text in sync with the narration (word-by-word or block-by-block); option B appears only when the narrator reaches it. Never the whole question at once.
TTS + captions:
5. TTS gets `kit.normalize(text)` (done inside `kit.tts`): option letters spelled phonetically ("A or B" -> "Ay or Bee"), %, $, &, #N, vs, x10 spoken. Captions are ALWAYS built from the original script (keep %, $), never from ASR.
6. Caption timing comes from forced alignment (`asr.align_words`, offline sherpa-onnx model, GitHub release, cached in ~/.cache/asr); toy3d shows words as they are spoken.
7. Gentle trim (-55 dB) with pre/post pad so syllable edges are never clipped; >= 0.5 s of silence after the last word before the video ends (toy3d end_hold >= 0.6; Petty Court end tail 0.55 s).
Mix:
8. `kit.polish(vo, rest)` on every mix: light VO compression (3:1) + sidechain auto-ducking (-7 dB) of music/SFX under speech.
Layout:
9. No text over the active content layer: hook banners, CTAs and caption boxes sit on a blurred + darkened backdrop (`kit.backdrop`) or in a dedicated screen zone. Final CTA in chat formats goes on a blurred full-frame layer.
QC (qc.py, hard gates): `script_words_voiced(asr>=70%)`, `last_sentence_not_cut`, `tail_padding(>=0.4s)`. Pass `--script` when the generator does not write the script into the mix sidecar. Read the "ASR did not hear" warning and judge by ear-proxy (the ASR is small; proper nouns like Pfeffernuesse/1630s show up there harmlessly).
Rubric adds a manual check: claims on screen match visuals (timers, counts) + staged reveal on question videos.
