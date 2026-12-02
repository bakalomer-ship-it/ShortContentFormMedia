import json, re, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'common'))
try: from asr import align_words
except Exception: align_words = None
name=sys.argv[1]; S=json.load(open('scripts/'+name+'.json')); m=json.load(open(f'vo_{name}/meta.json'))
def wt(w):
    s=re.sub(r'[^A-Za-z0-9]','',w); n=max(1,len(s))
    if s.isdigit(): n=len(s)*3
    return n+2+(6 if w[-1] in ',.?' else 0)
t=0; lines=[]; words=[]
for i,x in enumerate(m):
    t+= 0.05 if i==0 else S['gap']+(0.12 if i in (1,) else 0)
    st=t; d=x['dur']; ws=x['text'].split(); W=[wt(w) for w in ws]; tot=sum(W); c=st
    al=None
    if align_words:  # forced alignment of the script words against the actual TTS audio (Omer 2026-12-01)
        try: al=align_words(f'vo_{name}/l{i}.wav', ws, d)
        except Exception as e: print('align failed', e)
    for j,(w,k) in enumerate(zip(ws,W)):
        if al:
            a0=st+al[j]; a1=st+(al[j+1] if j+1<len(al) else d); words.append({'w':w,'t0':round(a0,3),'t1':round(max(a1,a0+0.08),3),'line':i})
        else:
            dd=d*k/tot; words.append({'w':w,'t0':round(c,3),'t1':round(c+dd,3),'line':i}); c+=dd
    lines.append({'i':i,'t0':round(st,3),'t1':round(st+d,3),'text':x['text']}); t=st+d
T=round(t+0.8,2)
json.dump({'total':T,'lines':lines,'words':words,'beats':S['beats'],'name':name,'music':S.get('music',{})},open(f'tl_{name}.json','w'))
print(name,'total',T)
