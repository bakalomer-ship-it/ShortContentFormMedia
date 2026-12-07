#!/bin/bash
# usage: compose.sh raw.mp4 overlay.png audio.wav out.mp4
I=$(ffmpeg -hide_banner -nostats -i "$3" -af ebur128 -f null - 2>&1 | grep -A3 Summary | grep "I:" | awk '{print $2}')
G=$(python3 -c "print(-14-($I))")
ffmpeg -y -loglevel error -i "$1" -loop 1 -i "$2" -i "$3" -filter_complex "[0:v][1:v]overlay=0:0:shortest=1,format=yuv420p[v];[2:a]volume=${G}dB,alimiter=limit=0.78:level=disabled[a]" -map "[v]" -map "[a]" -c:v libx264 -crf 17 -preset slow -c:a aac -b:a 192k -t 18 -movflags +faststart "$4"
