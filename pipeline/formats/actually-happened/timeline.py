import json, re, sys
name=sys.argv[1]; S=json.load(open('scripts/'+name+'.json')); m=json.load(open(f'vo_{name}/meta.json'))
def wt(w):
    s=re.sub(r'[^A-Za-z0-9]','',w); n=max(1,len(s))
    if s.isdigit(): n=len(s)*3
    return n+2+(6 if w[-1] in ',.?' else 0)
t=0; lines=[]; words=[]
for i,x in enumerate(m):
    t+= 0.05 if i==0 else S['gap']+(0.12 if i in (1,) else 0)
    st=t; d=x['dur']; ws=x['text'].split(); W=[wt(w) for w in ws]; tot=sum(W); c=st
    for w,k in zip(ws,W):
        dd=d*k/tot; words.append({'w':w,'t0':round(c,3),'t1':round(c+dd,3),'line':i}); c+=dd
    lines.append({'i':i,'t0':round(st,3),'t1':round(st+d,3),'text':x['text']}); t=st+d
T=round(t+0.8,2)
json.dump({'total':T,'lines':lines,'words':words,'beats':S['beats'],'name':name},open(f'tl_{name}.json','w'))
print(name,'total',T)
