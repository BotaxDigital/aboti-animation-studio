#!/bin/bash
# usage: stills.sh name t1 t2 ...   -> renders half-scale stills one at a time, then a contact sheet
cd "$(dirname "$0")"; [ -f .chrome ] && source .chrome; BX=${CH:+--browser-executable=$CH}; GL=${GL:-angle}; name=$1; shift; files=()
for t in "$@"; do f=$(python3 -c "print(round($t*30))"); out=stills/${name}_$f.png
  npx remotion still src/index.jsx GalvestonSample $out --frame=$f --scale=0.5 --gl=$GL $BX --log=error >/dev/null 2>&1; files+=($out); done
python3 - "$name" "${files[@]}" <<'PY'
import sys; from PIL import Image, ImageDraw
name=sys.argv[1]; fs=sys.argv[2:]; ims=[Image.open(f).resize((270,480)) for f in fs]
n=len(ims); cols=min(n,5); rows=(n+cols-1)//cols
sheet=Image.new('RGB',(cols*274,rows*500),'white'); d=ImageDraw.Draw(sheet)
for i,(im,f) in enumerate(zip(ims,fs)):
  x=(i%cols)*274; y=(i//cols)*500; sheet.paste(im,(x+2,y+2)); d.text((x+6,y+484),f.split('_')[-1],fill='black')
sheet.save(f'stills/sheet_{name}.png')
PY
echo done
