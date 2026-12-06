#!/bin/bash
# HDR10 final: 4 parallel PNG sequences (16-bit-safe path, no 8-bit YUV banding), encoded afterwards by encode_hdr.sh
cd "$(dirname "$0")"; source .chrome; N=$(python3 -c "import json,math;print(math.ceil(json.load(open('sentence_times.json'))['total']*30))"); P=4; step=$(( (N + P - 1) / P ))
rm -rf out/seq*; mkdir -p out
for i in $(seq 0 $((P-1))); do a=$((i*step)); b=$(( (i+1)*step - 1 )); [ $b -ge $N ] && b=$((N-1))
  timeout 9000 npx remotion render src/index.jsx Stonehenge out/seq$i --sequence --image-format=png --frames=$a-$b --gl=swangle --browser-executable=$CH --concurrency=1 --timeout=180000 --log=error > out/seq$i.log 2>&1 &
done
wait
echo ALLDONE > out/render_done.txt
