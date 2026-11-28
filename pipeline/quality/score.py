"""Record rubric scores; enforce pass bar; optionally promote to series reference.
python score.py ID --series S --hook N --pacing N --captions N --sound N --payoff N --originality N [--promote --sheet PATH] [--note TXT]"""
import argparse, json, os, shutil, sys, datetime
H = os.path.dirname(os.path.abspath(__file__)); LOG = os.path.join(H, 'scores.json'); REF = os.path.join(H, 'references.json')
ap = argparse.ArgumentParser(); ap.add_argument('id'); ap.add_argument('--series', required=True)
C = ['hook', 'pacing', 'captions', 'sound', 'payoff', 'originality']
for c in C: ap.add_argument('--' + c, type=int, required=True)
ap.add_argument('--promote', action='store_true'); ap.add_argument('--sheet'); ap.add_argument('--note', default='')
a = ap.parse_args(); sc = {c: getattr(a, c) for c in C}; avg = sum(sc.values()) / len(C)
refs = json.load(open(REF)) if os.path.exists(REF) else {}
ref = refs.get(a.series)
ok = min(sc.values()) >= 3 and avg >= 3.8 and (ref is None or sc['hook'] >= ref['scores']['hook'])
log = json.load(open(LOG)) if os.path.exists(LOG) else []
log.append(dict(id=a.id, series=a.series, scores=sc, avg=round(avg, 2), passed=ok, note=a.note, at=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='minutes')))
json.dump(log, open(LOG, 'w'), indent=1, ensure_ascii=False)
if ok and (a.promote or ref is None or avg > ref['avg']):
    if a.sheet: shutil.copy(a.sheet, os.path.join(H, 'refs', a.series + '.png'))
    refs[a.series] = dict(id=a.id, scores=sc, avg=round(avg, 2)); json.dump(refs, open(REF, 'w'), indent=1); print('REFERENCE UPDATED ->', a.id)
print(('PASS' if ok else 'FAIL'), round(avg, 2), sc); sys.exit(0 if ok else 1)
