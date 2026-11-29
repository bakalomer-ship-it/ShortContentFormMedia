import json, subprocess, soundfile as sf, sys, os
from kokoro_onnx import Kokoro
T=os.environ.get('TTS_DIR',os.path.expanduser('~/.cache/kokoro'))+'/'
name=sys.argv[1]
k=Kokoro(T+'kokoro.onnx',T+'voices.bin')
S=json.load(open('scripts/'+name+'.json')); voice=S.get('voice','am_michael'); sp=S.get('speed',1.25); os.makedirs('vo_'+name,exist_ok=True); meta=[]
for i,t in enumerate(S['lines']):
    a,sr=k.create(t,voice=voice,speed=sp,lang='en-us'); sf.write(f'vo_{name}/raw{i}.wav',a,sr)
    af="silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,aresample=48000"
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'vo_{name}/raw{i}.wav','-af',af,'-ac','1',f'vo_{name}/l{i}.wav'],check=True)
    meta.append({'text':t,'dur':sf.info(f'vo_{name}/l{i}.wav').duration})
json.dump(meta,open(f'vo_{name}/meta.json','w'),indent=1)
