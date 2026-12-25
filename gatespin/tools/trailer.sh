#!/bin/sh
# Joins the eight clips into store/trailer.mp4. Run from the gatespin folder after: for n in 0 1 2 3 4 5 6 7; do node tools/store.js clip $n; done
set -e
cd dist/trailer
for n in 0 1 2 3 4 5 6 7; do echo "file 'clip$n.mp4'"; done > list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -af loudnorm=I=-16:TP=-1.5 -c:v libx264 -crf 21 -preset medium -pix_fmt yuv420p -c:a aac -ar 44100 -b:a 160k -movflags +faststart ../../store/trailer.mp4
