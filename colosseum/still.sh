#!/bin/bash
# usage: still.sh name t [scale]  -> stills/name.png
cd "$(dirname "$0")"; source .chrome; f=$(python3 -c "print(round($2*30))"); sc=${3:-0.5}
npx remotion still src/index.jsx Colosseum stills/$1.png --frame=$f --scale=$sc --gl=swangle --browser-executable=$CH --timeout=300000 2>&1 | tail -15
