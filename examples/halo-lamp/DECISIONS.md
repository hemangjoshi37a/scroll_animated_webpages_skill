# Decisions

Assumptions made after the wizard closed. Each is a real choice; correct any
that are wrong and the build will follow.

| # | Assumption | Why | Change it in |
|---|---|---|---|
| 1 | Product is a desk lamp named "Halo" | Smoke-test subject; wizard answers were simulated | `src/content.ts` |
| 2 | Hero sequence rendered procedurally, not AI | `image-gen-mcp` timed out twice against OpenAI | `tools/render-frames.mjs`, or drop real frames into `public/frames/hero/` |
| 3 | 48 frames @ 1600px, WebP q80 | Mid-range of the 36–60 budget; lands at 0.45 MB | `make-frames.sh` args |
| 4 | System font stack, no webfont | Keeps the example dependency-free; a real build should self-host a display face | `src/styles/base.css` |
| 5 | Copy, specs and price are invented | No real product brief | `src/content.ts` |
| 6 | No pinning below 768px | Mobile browser chrome resizes the viewport mid-scroll and makes pins jump | `src/motion/beats.ts` (`mm.add`) |
| 7 | Total scroll cost 8 | Inside the 5–9 target band | `scroll-score.json` |

## Worth a second look

- **Frames are procedural.** They read as a stylised lamp, not a photograph.
  Swap in a real render/interpolation for production; nothing else changes.
- **Copy is placeholder.** Every string is in `src/content.ts`.
- **Hero copy sits inside the ring.** Deliberate, but it depends on the ring
  staying centred in the frame. A different sequence may need the copy moved.
