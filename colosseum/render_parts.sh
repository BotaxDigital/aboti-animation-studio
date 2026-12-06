#!/bin/bash
# 4 parallel parts -> out/full_silent.mp4 -> + voice-over -> out/colosseum_preview.mp4 (1080x1920, H.264, SDR)
cd "$(dirname "$0")"; source .chrome; N=$(python3 -c "import json,math;print(math.ceil(json.load(open('sentence_times.json'))['total']*30))"); P=4; step=$(( (N + P - 1) / P ))
rm -f out/part*.mp4 out/list.txt out/render_done.txt
for i in $(seq 0 $((P-1))); do a=$((i*step)); b=$(((i+1)*step-1)); [ $b -ge $N ] && b=$((N-1))
  npx remotion render src/index.jsx Colosseum out/part$i.mp4 --frames=$a-$b --gl=swangle --browser-executable=$CH --concurrency=1 --timeout=300000 --image-format=jpeg --jpeg-quality=95 --crf=15 --muted > out/part$i.log 2>&1 &
  echo "file 'part$i.mp4'" >> out/list.txt; done
wait
npx remotion ffmpeg -y -f concat -safe 0 -i out/list.txt -c copy out/full_silent.mp4 > out/concat.log 2>&1
npx remotion ffmpeg -y -i out/full_silent.mp4 -i public/voiceover.wav -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart out/colosseum_preview.mp4 > out/mux.log 2>&1
echo ALLDONE > out/render_done.txt
