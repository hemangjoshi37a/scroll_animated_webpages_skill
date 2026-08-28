#!/usr/bin/env bash
# Re-encode a video so EVERY frame is a keyframe — required for scroll scrubbing.
# Browsers seek only to keyframes; without this, scrubbing visibly snaps.
#
#   ./optimize-video.sh input.mp4 public/video/hero.mp4 [WIDTH]
set -euo pipefail

SRC=${1:?usage: optimize-video.sh <in> <out> [width]}
OUT=${2:?usage: optimize-video.sh <in> <out> [width]}
WIDTH=${3:-1280}

command -v ffmpeg >/dev/null || { echo "ffmpeg required"; exit 1; }
mkdir -p "$(dirname "$OUT")"

ffmpeg -loglevel error -y -i "$SRC" \
  -vf "scale=${WIDTH}:-2" \
  -c:v libx264 -crf 23 -pix_fmt yuv420p \
  -g 1 -x264-params keyint=1:min-keyint=1:scenecut=0 \
  -movflags +faststart -an \
  "$OUT"

MB=$(du -m "$OUT" | cut -f1)
echo "✓ ${OUT} (${MB} MB, every frame a keyframe)"
[ "$MB" -gt 8 ] && echo "! over 8 MB — shorten the clip or drop width; consider a frame sequence instead"
exit 0
