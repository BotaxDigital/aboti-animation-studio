#!/bin/bash
# usage: shots.sh prefix t1 t2 ... -> stills/prefix_<t>.png (4 parallel, 240s timeout each) and stills/sheet_prefix.png
cd "$(dirname "$0")"; pre=$1; shift; fs=(); n=0
for t in "$@"; do timeout 240 ./still.sh ${pre}_$t $t 0.35 >/dev/null 2>&1 & fs+=(stills/${pre}_$t.png); n=$((n+1)); if [ $((n%4)) -eq 0 ]; then wait; fi; done; wait
python3 - "$pre" "${fs[@]}" <<'PY'
import sys; from PIL import Image, ImageDraw
pre=sys.argv[1]; fs=sys.argv[2:]; ims=[]
for f in fs:
    try: ims.append((Image.open(f), f.split('_')[-1][:-4]))
    except Exception as e: print('missing',f)
w,h=ims[0][0].size; s=Image.new('RGB',(len(ims)*w,h),'white'); d=ImageDraw.Draw(s)
for i,(im,l) in enumerate(ims): s.paste(im,(i*w,0)); d.text((i*w+4,4),l,fill='red')
s.save(f'stills/sheet_{pre}.png'); print(s.size)
PY
