"""Generate voice-over for episode N: python vo_ep.py N  -> voN/*.wav + voN/meta.json"""
import json, os, subprocess, sys, soundfile as sf, numpy as np
from kokoro_onnx import Kokoro
from episodes import EPISODES
N=int(sys.argv[1]); E=EPISODES[N]
T=os.environ.get('TTS_DIR', os.path.expanduser('~/.cache/kokoro'))+'/'
k=Kokoro(T+'kokoro.onnx',T+'voices.bin')
V={'judge':('bm_george',0.88,0.86),'clip':('am_puck',1.12,1.04),'def':E['def_voice'],'wit':E['wit_voice']}
def fx(raw,out,p):
    sub=f"asetrate={int(24000*p)},aresample=48000,atempo={1/p:.4f},silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',raw,'-af',sub,'-ac','1','-ar','48000',out],check=True)
def crowd(out):
    parts=[]
    for j,(v,p) in enumerate([('af_sarah',1.05),('am_adam',0.9),('bf_emma',1.15),('am_eric',0.95),('af_nicole',1.0)]):
        a,sr=k.create("Ooooooh!",voice=v,speed=0.8,lang='en-us'); sf.write(f'vo{N}/c{j}.wav',a,sr); fx(f'vo{N}/c{j}.wav',f'vo{N}/cc{j}.wav',p)
        parts.append(sf.read(f'vo{N}/cc{j}.wav')[0])
    L=max(len(x) for x in parts)+4800; mix=np.zeros(L)
    for j,x in enumerate(parts): o=j*700; mix[o:o+len(x)]+=x
    mix/=np.abs(mix).max()*1.2; sf.write(out,mix,48000)
os.makedirs(f'vo{N}',exist_ok=True); meta=[]
for i,(who,text) in enumerate(E['lines']):
    out=f'vo{N}/l{i}.wav'
    if who=='crowd':
        crowd(out); text="Ooooooh!"
    else:
        v,sp,p=V[who]; a,sr=k.create(text,voice=v,speed=sp,lang='en-us'); sf.write(f'vo{N}/raw{i}.wav',a,sr); fx(f'vo{N}/raw{i}.wav',out,p)
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out]))
    meta.append({'who':who,'text':text,'file':out,'dur':d})
json.dump(meta,open(f'vo{N}/meta.json','w'),indent=1); print(N,'total vo',round(sum(m['dur'] for m in meta),1))
