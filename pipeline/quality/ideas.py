"""Idea bank: blocks repeated topics, hooks and openings across ALL series.
python ideas.py check --series S --topic "..." --hook "..." --opening "visual description of frame 0"
python ideas.py add   --series S --id ID --topic "..." --hook "..." --opening "..."
check exits 1 (BLOCKED) if topic/hook too similar to anything in the same series, or hook/opening too similar to any of the last 10 videos channel-wide."""
import argparse, json, os, sys, re, difflib, datetime
H = os.path.dirname(os.path.abspath(__file__)); BANK = os.path.join(H, 'idea_bank.json')
ap = argparse.ArgumentParser(); ap.add_argument('cmd', choices=['check', 'add']); ap.add_argument('--series', required=True)
ap.add_argument('--id'); ap.add_argument('--topic', required=True); ap.add_argument('--hook', required=True); ap.add_argument('--opening', default='')
a = ap.parse_args(); bank = json.load(open(BANK)) if os.path.exists(BANK) else []
norm = lambda s: re.sub(r'[^a-z0-9 ]', '', s.lower()).strip()
def sim(x, y):
    x, y = norm(x), norm(y)
    if not x or not y: return 0
    r = difflib.SequenceMatcher(None, x, y).ratio(); wx, wy = set(x.split()), set(y.split())
    j = len(wx & wy) / max(1, len(wx | wy)); return max(r, j)
if a.cmd == 'check':
    probs = []
    for e in bank:
        if e['series'] == a.series and sim(a.topic, e['topic']) > .6: probs.append(f"topic ~ {e['id']}: {e['topic']}")
        if e['series'] == a.series and sim(a.hook, e['hook']) > .6: probs.append(f"hook ~ {e['id']}: {e['hook']}")
    for e in bank[-10:]:
        if sim(a.hook, e['hook']) > .7: probs.append(f"hook ~ recent {e['id']}: {e['hook']}")
        if a.opening and e.get('opening') and sim(a.opening, e['opening']) > .7: probs.append(f"opening ~ recent {e['id']}: {e['opening']}")
    print('BLOCKED:\n  ' + '\n  '.join(probs) if probs else 'OK: fresh idea'); sys.exit(1 if probs else 0)
bank.append(dict(id=a.id, series=a.series, topic=a.topic, hook=a.hook, opening=a.opening, at=datetime.date.today().isoformat()))
json.dump(bank, open(BANK, 'w'), indent=1, ensure_ascii=False); print('added', a.id)
