#!/bin/bash
# Renders the video in 4 frame ranges in parallel (separate browsers = separate software-GL processes), then joins them.
cd "$(dirname "$0")"; [ -f .chrome ] && source .chrome; BX=${CH:+--browser-executable=$CH}; GL=${GL:-angle}; N=$(python3 -c "import json,math;print(math.ceil(json.load(open('sentence_times.json'))['total']*30))"); P=${P:-4}; step=$(( (N + P - 1) / P ))
rm -f out/part*.mp4 out/list.txt
for i in $(seq 0 $((P-1))); do a=$((i*step)); b=$(( (i+1)*step - 1 )); [ $b -ge $N ] && b=$((N-1))
  npx remotion render src/index.jsx GalvestonSample out/part$i.mp4 --frames=$a-$b --gl=$GL $BX --concurrency=1 --image-format=jpeg --jpeg-quality=92 --crf=17 --muted > out/part$i.log 2>&1 &
  echo "file 'part$i.mp4'" >> out/list.txt; done
wait
npx remotion ffmpeg -y -f concat -safe 0 -i out/list.txt -c copy out/full_silent.mp4 > out/concat.log 2>&1
echo ALLDONE
