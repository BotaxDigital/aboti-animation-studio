# Voice-over sementara dengan espeak-ng (Windows/Mac/Linux). Satu kalimat per baris di vo_lines.txt.
# Hasil: public/voiceover.wav + sentence_times.json (dipakai untuk timing kamera & adegan).
import subprocess, os, sys
lines = open('vo_lines.txt', encoding='utf-8').read().strip().split('\n')
for i, l in enumerate(lines):
    subprocess.run(['espeak-ng', '-v', 'id', '-s', '160', '-p', '42', '-w', f's{i}.wav', l], check=True)
subprocess.run([sys.executable, 'join_vo.py'], check=True)
for i in range(len(lines)): os.remove(f's{i}.wav')
