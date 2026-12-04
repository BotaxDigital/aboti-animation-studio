#!/bin/bash
# Placeholder voice-over: espeak-ng Indonesian, one wav per sentence, joined with gaps.
i=0; while IFS= read -r l; do espeak-ng -v id -s 188 -p 42 -w s$i.wav "$l"; i=$((i+1)); done < vo_lines.txt
python3 join_vo.py && rm -f s*.wav
