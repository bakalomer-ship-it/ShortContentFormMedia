#!/bin/bash
# usage: ./make.sh <ep-module> <script-name> <out.mp4>   e.g. ./make.sh emu emu20 /tmp/emu20.mp4
# needs: ../../petty-court/setup.sh run once (Kokoro TTS), node + playwright chromium (preinstalled in Claude cloud), ffmpeg
set -e; cd "$(dirname "$0")"
EP=$1; S=$2; OUT=$3
[ -d node_modules/three ] || npm i --silent
pip install -q scipy soundfile kokoro-onnx 2>&1 | tail -1
python3 vo.py $S && python3 timeline.py $S
node render.cjs $EP tl_$S.json /tmp/ah_$S.mp4 | grep -v "GL Driver"
cp sfx_$EP.json /tmp/ah_sfx_$S.json
python3 engine/audio.py tl_$S.json vo_$S /tmp/ah_sfx_$S.json /tmp/ah_$S.wav
ffmpeg -y -v error -i /tmp/ah_$S.mp4 -i /tmp/ah_$S.wav -map 0:v:0 -map 1:a:0 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=7 -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT"
cp /tmp/ah_$S.wav.mix.json "$OUT.mix.json"
echo "done $OUT"
