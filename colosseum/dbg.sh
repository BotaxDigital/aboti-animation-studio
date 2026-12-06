#!/bin/bash
# usage: dbg.sh name t px py pz lx ly lz [scale]  -> still with a custom camera
cd "$(dirname "$0")"; source .chrome; f=$(python3 -c "print(round($2*30))"); sc=${9:-0.5}
npx remotion still src/index.jsx Colosseum stills/$1.png --frame=$f --scale=$sc --props="{\"dbg\":{\"p\":[$3,$4,$5],\"l\":[$6,$7,$8]}}" --gl=swangle --browser-executable=$CH --timeout=300000 2>&1 | grep -E "rror|Rendered 1/1" | head
