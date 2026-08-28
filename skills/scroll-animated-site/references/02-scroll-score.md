# Phase 2 — The Scroll Score

`scroll-score.json` is the blueprint. Write it before any component. The build
implements it; the verifier checks against it; the user reads it to understand
what the page does. When the built page and the Score disagree, the Score is
wrong — update it, don't leave it stale.

## Why a blueprint at all

Scroll animation fails when it is written ad hoc, section by section, because
every beat competes for the same finite resource: **scroll distance**. Deciding
distances globally, up front, is what keeps a page from feeling either rushed or
interminable.

## Schema

```jsonc
{
  "meta": {
    "subject":  "Aurora X1 wireless headphones",
    "type":     "product",          // person | product | company | event | cause
    "goal":     "buy",              // contact | buy | understand | register
    "stack":    "vite-vanilla",     // vite-vanilla | vite-react | next
    "created":  "2026-08-28"
  },

  "theme": {
    "bg": "#08080a", "fg": "#f4f4f5", "muted": "#8a8a94", "accent": "#ff4d17",
    "font": { "display": "General Sans", "body": "Inter" },
    "radius": "2px"
  },

  "motion": {
    "intensity":     "cinematic",   // cinematic | balanced | restrained
    "smoothScroll":  false,         // Lenis — OPT-IN. true only if the user asked for smooth scroll
    "reducedMotion": "degrade",     // degrade | none
    "mobilePinning": false          // pin on <768px? default false
  },

  "beats": [
    {
      "id":       "hero",
      "pattern":  "media-scrub-sequence",
      "section":  "Hero",
      "cost":     2.5,              // in viewport heights
      "pin":      true,
      "scrub":    1,
      "start":    "top top",
      "end":      "+=250%",
      "asset":    { "kind": "sequence", "dir": "/frames/hero",
                    "count": 48, "pad": 3, "ext": "webp" },
      "overlay":  [
        { "at": 0.00, "el": "h1",     "text": "Sound, rebuilt." },
        { "at": 0.45, "el": ".claim", "text": "42 hours. No noise." },
        { "at": 0.90, "el": ".cta",   "text": "Pre-order" }
      ]
    },
    {
      "id":      "features",
      "pattern": "sticky-stack",
      "cost":    3,
      "items":   ["Adaptive ANC", "42-hour battery", "Spatial audio"]
    },
    {
      "id":      "gallery",
      "pattern": "horizontal-scroll",
      "cost":    2,
      "items":   6
    },
    {
      "id":      "cta",
      "pattern": "text-reveal",
      "cost":    1
    }
  ]
}
```

## Beat fields

| Field | Meaning |
|---|---|
| `id` | Unique; becomes the DOM id and the ScrollTrigger `id` |
| `pattern` | One of the 12 in `03-pattern-library.md` |
| `cost` | Scroll distance in viewport heights. **Budget this globally.** |
| `pin` | Whether the stage pins. Only one beat may pin at a time. |
| `scrub` | `true`, or seconds of catch-up lag (1–1.5 feels cinematic) |
| `start` / `end` | ScrollTrigger syntax. `end: "+=N%"` should equal `cost × 100` |
| `asset` | Where the media is and how it's named |
| `overlay` | Text/UI keyed to timeline progress `0..1` via `at` |

## Budgeting scroll distance

Sum every `cost`. Total page height ≈ `100vh × (1 + Σ cost)`.

| Σ cost | Feel |
|---|---|
| < 3 | Abrupt — beats collide, nothing lands |
| **5–9** | **Target.** Deliberate, never tedious |
| > 12 | A chore. Cut beats or reduce costs. |

Rules of thumb: a pinned media scrub earns 2–3; a sticky stack earns ~1 per card;
a reveal earns 0.75–1; a horizontal scroll earns 0.4 per panel. If the total
overruns, cut a *beat* rather than shaving every cost — a page of half-length
animations reads as broken, not as brisk.

## Ordering

1. **Open with the strongest visual.** The hero beat is the reason the page
   exists; do not warm up to it.
2. **Alternate density.** A pinned scrub should be followed by something that
   reads fast. Two heavy beats in a row exhaust the reader.
3. **One pin at a time.** Overlapping pinned ranges is the top cause of the
   "sections overlap" bug.
4. **End on the goal.** The last beat is whatever Q2 of the wizard named.

## Validating the Score before building

- Every `pattern` is one of the 12 known names
- Exactly one beat has the page's dominant visual
- No two pinned beats overlap in scroll range
- Every `asset` path has a real file by the end of Phase 3
- Σ `cost` is between 4 and 10
- Final beat matches the wizard's stated goal
