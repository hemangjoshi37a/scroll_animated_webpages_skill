#!/usr/bin/env bash
# Video -> budget-enforced WebP frame sequence for canvas scroll scrubbing.
#
#   ./make-frames.sh hero.mp4 public/frames/hero [FRAMES] [WIDTH] [QUALITY]
#
# Defaults: 48 frames, 1600px wide, WebP q80, hard budget 4 MB.
set -euo pipefail

SRC=${1:?usage: make-frames.sh <video> <outdir> [frames] [width] [quality]}
OUT=${2:?usage: make-frames.sh <video> <outdir> [frames] [width] [quality]}
FRAMES=${3:-48}
WIDTH=${4:-1600}
QUALITY=${5:-80}
BUDGET_MB=${BUDGET_MB:-4}

command -v ffmpeg >/dev/null || { echo "ffmpeg required: apt install ffmpeg"; exit 1; }
[ -f "$SRC" ] || { echo "no such file: $SRC"; exit 1; }

DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$SRC")
FPS=$(awk -v f="$FRAMES" -v d="$DUR" 'BEGIN{ printf "%.4f", f/d }')
echo "→ ${SRC}: ${DUR}s, extracting ${FRAMES} frames @ ${FPS}fps, ${WIDTH}px wide"

rm -rf "$OUT"; mkdir -p "$OUT"
ffmpeg -loglevel error -i "$SRC" \
  -vf "fps=${FPS},scale=${WIDTH}:-2" \
  -frames:v "$FRAMES" -q:v 2 \
  "$OUT/%03d.jpg"

# WebP via cwebp if present, else ffmpeg's libwebp (ffmpeg is already required,
# so this path almost always works and avoids an extra system package).
if command -v cwebp >/dev/null; then
  for f in "$OUT"/*.jpg; do
    cwebp -quiet -q "$QUALITY" "$f" -o "${f%.jpg}.webp"
  done
  rm -f "$OUT"/*.jpg
  EXT=webp
elif [ -n "$(ffmpeg -hide_banner -encoders 2>/dev/null | grep libwebp || true)" ]; then
  echo "  (cwebp not found — encoding WebP with ffmpeg libwebp)"
  for f in "$OUT"/*.jpg; do
    ffmpeg -loglevel error -y -i "$f" -c:v libwebp -quality "$QUALITY" "${f%.jpg}.webp"
  done
  rm -f "$OUT"/*.jpg
  EXT=webp
else
  echo "! No WebP encoder (install 'webp', or use an ffmpeg build with libwebp)"
  echo "  keeping JPEG — expect roughly 3x the weight"
  EXT=jpg
fi

COUNT=$(find "$OUT" -name "*.${EXT}" | wc -l)
BYTES=$(du -sb "$OUT" | cut -f1)
MB=$(awk -v b="$BYTES" 'BEGIN{ printf "%.2f", b/1048576 }')

echo "→ ${COUNT} frames, ${MB} MB in ${OUT}"
echo
echo "  const COUNT = ${COUNT};"
echo "  const src = (i) => \`${OUT#public}/\${String(i).padStart(3,'0')}.${EXT}\`;"
echo

if awk -v m="$MB" -v b="$BUDGET_MB" 'BEGIN{ exit !(m > b) }'; then
  echo "✗ OVER BUDGET (${MB} MB > ${BUDGET_MB} MB)"
  echo "  retry: quality ${QUALITY}→70, frames ${FRAMES}→36, or width ${WIDTH}→1280"
  exit 2
fi
echo "✓ within ${BUDGET_MB} MB budget"
