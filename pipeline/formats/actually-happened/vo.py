import json, subprocess, soundfile as sf, sys, os
from kokoro_onnx import Kokoro
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'common')); from kit import normalize, ensure_punct
T=os.environ.get('TTS_DIR',os.path.expanduser('~/.cache/kokoro'))+'/'
name=sys.argv[1]
k=Kokoro(T+'kokoro.onnx',T+'voices.bin')
S=json.load(open('scripts/'+name+'.json')); voice=S.get('voice','am_michael'); sp=S.get('speed',1.25); os.makedirs('vo_'+name,exist_ok=True); meta=[]
for i,t in enumerate(S['lines']):
    t=ensure_punct(t); say=normalize(t)
    for a_,b_ in S.get('say',{}).items(): say=say.replace(a_,b_)
    a,sr=k.create(say,voice=voice,speed=sp,lang='en-us'); sf.write(f'vo_{name}/raw{i}.wav',a,sr)
    af="silenceremove=start_periods=1:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_threshold=-55dB,areverse,aresample=48000,adelay=10,apad=pad_dur=0.05"
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'vo_{name}/raw{i}.wav','-af',af,'-ac','1',f'vo_{name}/l{i}.wav'],check=True)
    meta.append({'text':t,'dur':sf.info(f'vo_{name}/l{i}.wav').duration})
json.dump(meta,open(f'vo_{name}/meta.json','w'),indent=1)
