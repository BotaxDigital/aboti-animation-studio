#!/bin/bash
# Render video penuh di Mac/Linux -> out/final.mp4
cd "$(dirname "$0")"; [ -d node_modules ] || npm install
npm run render && npm run mux && echo "SELESAI: out/final.mp4"
