# Phase 3 — Asset Pipeline

Assets decide whether the page reads as authored or as a template. Produce them
before Phase 5 — building against placeholders means building twice.

## Source order

1. **User-supplied.** Always wins. Ask in the wizard, never after.
2. **Generated.** `mcp__image-gen-mcp__generate_image` / `edit_image`.
3. **Considered placeholder.** Only for a beat the user explicitly deferred, and
   it is a gradient/type composition — never a grey box.

---

## Generating stills

```
mcp__image-gen-mcp__generate_image
  model:  "gpt-image-2"           # transparent bg + up to 3840x2160
  size:   "1536x1024"             # or "3840x2160" for a hero
  quality:"high"
  output_format: "webp"
  background: "transparent"       # products — composite over any bg
```

Prompt like an art director, not a search engine. Name the subject, the lighting,
the lens, the surface, the mood, the palette — and the negative space the layout
needs.

> Studio product photograph of matte-black over-ear headphones, floating at a
> three-quarter angle, single soft key light from upper left, deep rim light on
> the right edge, seamless charcoal background, shallow depth of field, 85 mm
> lens, cinematic colour grade, generous empty space in the upper third for a
> headline.

`edit_image` turns a real product photo into a styled render — the highest-value
call in this pipeline, because it keeps the actual product's geometry while
restyling everything around it.

---

## The image-sequence hero

The Apple-style "product transforms as you scroll". Chain:

```
first frame ──┐
              ├─→ interpolated video ─→ extracted frames ─→ WebP ─→ canvas scrub
last frame  ──┘
```

### 1 · The two keyframes

Generate the **start** and **end** states of one continuous motion — same
subject, same lighting, same framing, differing only in the thing that changes.
Consistency between these two decides whether the interpolation looks like motion
or like a cross-fade.

- Start: *"…assembled, centred, facing forward, on charcoal seamless."*
- End: *"…exploded into its components, parts suspended in mid-air with even
  spacing, identical lighting and camera position, on charcoal seamless."*

Repeat the lighting and camera language verbatim in both prompts.

### 2 · Interpolate

Whatever image-to-video tool the user has (Veo, Kling, Runway, Wan, or a Hugging
Face Space) — the requirement is **start-frame + end-frame** support. 5–8 seconds
is right. If none is available, fall back to `media-scrub-video` with a filmed
clip, or to a CSS/GSAP transform sequence over a single still.

### 3 · Extract frames

```bash
# 48 frames, 1600px wide, from an 8s clip → 6 fps
ffmpeg -i hero.mp4 -vf "fps=6,scale=1600:-2" -q:v 3 frames/%03d.jpg

# WebP at ~q80 — typically 3-5x smaller than JPEG at equal quality.
# cwebp if installed; otherwise ffmpeg's libwebp, which needs no extra package.
for f in frames/*.jpg; do
  cwebp -q 80 "$f" -o "${f%.jpg}.webp" 2>/dev/null     || ffmpeg -loglevel error -y -i "$f" -c:v libwebp -quality 80 "${f%.jpg}.webp"
done
rm frames/*.jpg
du -sh frames/          # must be under 4 MB
```

`scripts/make-frames.sh` does this end to end with budget enforcement.

### 4 · Budget — the part that gets skipped

| Constraint | Value |
|---|---|
| Frame count | 36–60 (below 30 stutters; above 60 rarely reads) |
| Width | 1600 px (1080 px for a mobile set) |
| Total weight | **≤ 4 MB** |
| Format | WebP q75–85 |
| Naming | zero-padded, `001.webp` … |

Over budget, in order: drop quality to q70 → cut to 36 frames → narrow to
1280px. A beautiful sequence nobody waits for is worth less than a good one that
appears instantly.

Serve a lighter set under 768px:

```js
const dir = window.innerWidth < 768 ? '/frames/hero-sm' : '/frames/hero';
```

---

## Video scrubbing

Browsers seek only to keyframes, so a normally-encoded video snaps between
distant frames while scrubbing. Force every frame to be a keyframe:

```bash
ffmpeg -i input.mp4 \
  -vf "scale=1280:-2" \
  -c:v libx264 -crf 23 -pix_fmt yuv420p \
  -g 1 -x264-params keyint=1:min-keyint=1:scenecut=0 \
  -movflags +faststart -an \
  public/video/hero.mp4
```

`-g 1` is the entire trick. `-an` strips audio (scrub video is always muted).
The file gets substantially larger — keep it under ~8 MB and under 15 seconds.

Prefer the canvas sequence when the hero must be reliable on iOS, which throttles
programmatic video seeking.

---

## Everything else

**Fonts.** Two families maximum: display + body. Self-host as `woff2`, subset to
the glyphs used, `font-display: swap`, and `<link rel="preload">` the display
face. A late-swapping display font re-measures every SplitText line.

**Photography.** Export at 2× the largest CSS size, never above 2400px. WebP for
photos, SVG for marks. Always set `width`/`height` so nothing shifts.

**Total page budget.**

| Asset | Budget |
|---|---|
| Hero sequence *or* video | ≤ 4 MB / ≤ 8 MB |
| All other images | ≤ 2 MB |
| Fonts | ≤ 200 KB |
| JS (GSAP + Lenis + app) | ≤ 150 KB gzipped |
| **Total first load** | **≤ 6 MB, ideally under 3** |

Verify actual weight in Phase 6 with `browser_network_requests` — not by
estimating from file listings.
