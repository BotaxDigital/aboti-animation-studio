#!/bin/bash
# usage: render_range.sh FIRST LAST  -> out/range_silent.mp4 (6 parallel parts)
cd "$(dirname "$0")"; source .chrome; A=$1; Z=$2; N=$((Z-A+1)); P=6; step=$(( (N + P - 1) / P ))
rm -f out/rpart*.mp4 out/rlist.txt
for i in $(seq 0 $((P-1))); do a=$((A+i*step)); b=$((A+(i+1)*step-1)); [ $b -gt $Z ] && b=$Z
  timeout 6600 npx remotion render src/index.jsx Stonehenge out/rpart$i.mp4 --frames=$a-$b --gl=swangle --browser-executable=$CH --concurrency=1 --timeout=180000 --image-format=jpeg --jpeg-quality=92 --crf=17 --muted > out/rpart$i.log 2>&1 &
  echo "file 'rpart$i.mp4'" >> out/rlist.txt; done
wait
npx remotion ffmpeg -y -f concat -safe 0 -i out/rlist.txt -c copy out/range_silent.mp4 > out/rconcat.log 2>&1
echo ALLDONE
