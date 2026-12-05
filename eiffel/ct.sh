#!/bin/bash
# usage: ct.sh COMP t1 t2 ... -> stills/ct_COMP_t.png and a sheet
cd "$(dirname "$0")"; source .chrome; C=$1; shift; fs=()
for t in "$@"; do f=$(python3 -c "print(round($t*30))"); o=stills/ct_${C}_$f.png
 npx remotion still src/index.jsx $C $o --frame=$f --gl=swangle --browser-executable=$CH --timeout=180000 --log=error >/dev/null 2>&1; fs+=($o); done
python3 - "${fs[@]}" <<'PY'
import sys; from PIL import Image
fs=sys.argv[1:]; ims=[Image.open(f) for f in fs]; w,h=ims[0].size
s=Image.new('RGB',(w,h*len(ims)),'white')
for i,im in enumerate(ims): s.paste(im,(0,i*h))
s.save('stills/ct_sheet.png')
PY
echo done
