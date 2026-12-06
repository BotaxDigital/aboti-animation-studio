#!/bin/bash
# frames (PNG, PQ/BT.2020) -> HDR10 HEVC 10-bit + SDR BT.709 fallback, both with the voice-over
cd "$(dirname "$0")"; rm -rf out/frames; mkdir -p out/frames
python3 - <<'PY'
import os,re,glob
n=0
for d in sorted(glob.glob('out/seq[0-9]')):
    for f in sorted(glob.glob(d+'/element-*.png'),key=lambda p:int(re.findall(r'(\d+)\.png',p)[0])):
        k=int(re.findall(r'(\d+)\.png',f)[0]); os.symlink(os.path.abspath(f),'out/frames/f%05d.png'%k); n+=1
print(n,'frames')
PY
WAV=public/voiceover.wav
ffmpeg -y -loglevel error -framerate 30 -i out/frames/f%05d.png -i $WAV \
  -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt2020nc:flags=accurate_rnd+full_chroma_int,format=yuv420p10le" \
  -c:v libx265 -preset medium -crf 17 -pix_fmt yuv420p10le -tag:v hvc1 \
  -x265-params "profile=main10:colorprim=bt2020:transfer=smpte2084:colormatrix=bt2020nc:range=limited:master-display=G(13250,34500)B(7500,3000)R(34000,16000)WP(15635,16450)L(10000000,1):max-cll=1000,400:repeat-headers=1:vbv-maxrate=6200:vbv-bufsize=12400:log-level=error" \
  -color_primaries bt2020 -color_trc smpte2084 -colorspace bt2020nc -color_range tv \
  -c:a aac -b:a 160k -shortest out/stonehenge_final_hdr10.mp4
VF=$(cat pq2sdr_vf.txt)
ffmpeg -y -loglevel error -framerate 30 -i out/frames/f%05d.png -i $WAV \
  -vf "$VF,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -c:v libx264 -preset slow -crf 18 -maxrate 6500k -bufsize 13000k -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 160k -shortest -movflags +faststart out/stonehenge_final_sdr.mp4
ls -la out/*.mp4
