# GSAP + ScrollTrigger — the rules that break builds

Distilled from GSAP's official guidance and the failure modes that actually show
up. Read before writing ScrollTrigger code.

## Licensing — say this correctly

GSAP has been **100% free since v3.13**, including every former Club plugin:
SplitText, ScrollSmoother, MorphSVG, DrawSVG, Inertia, ScrambleText. Webflow
acquired GreenSock and released the lot.

```bash
npm install gsap        # everything, no key, no token
```

```js
import { SplitText } from 'gsap/SplitText';       // just works
```

Never install `gsap-trial`, never tell the user a plugin needs a membership, and
never work around a licence that no longer exists.

---

## The nine hard rules

### 1 · ScrollTrigger belongs on the timeline, never on a child

```js
// ❌ silently misbehaves
gsap.timeline().to('.a', { x: 100, scrollTrigger: { … } });

// ✅
gsap.timeline({ scrollTrigger: { … } }).to('.a', { x: 100 });
```

Nor may a ScrollTriggered animation be nested inside a parent timeline.
ScrollTriggers live on top-level animations only.

### 2 · One loop for Lenis and GSAP — *if* you are using Lenis at all

Smooth scroll is opt-in (see `08-failure-modes.md` §1). Prefer native scroll;
`scrub` already gives you the eased feel. When the user has asked for it:

```js
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));   // seconds → milliseconds
gsap.ticker.lagSmoothing(0);
```

Do **not** also run `requestAnimationFrame(raf)` for Lenis. Two loops sampling
each other's stale state is the root cause of nearly every "jitter", "markers
drift", "pins jump", and "scroll feels laggy" report. If you inherit code with a
standalone Lenis rAF loop, delete it.

### 3 · `ease: 'none'` wherever scroll drives position

Required on: `containerAnimation` tweens, parallax, media scrubs, progress
mapping. Any other ease breaks the 1:1 mapping and reads as lag rather than
motion.

### 4 · `scrub` **or** `toggleActions` — never both

They express different intentions (continuous vs. discrete). If both are set,
`scrub` wins and the `toggleActions` silently do nothing.

### 5 · `refresh()` after layout actually settles

Resize is handled automatically (debounced 200 ms). These are not:

```js
await document.fonts.ready;              // fonts change line boxes
await Promise.all(imgs.map(decode));     // images change heights
ScrollTrigger.refresh();
```

Stale trigger positions after load is the second most common bug in this
category, and it is invisible on a fast local machine with a warm cache.

### 6 · Never measure document height inside a refresh

ScrollTrigger **strips every pin spacer** while refreshing, measures natural
layout, then restores them. So an `end` function that reads document height runs
against the *unpinned* page:

```js
// ❌ reports the pre-pin height; a progress bar finishes early by exactly
//    the total height your pins add
end: () => ScrollTrigger.maxScroll(window)
trigger: document.body, end: 'bottom bottom'

// ✅ resolved by ScrollTrigger after spacers are restored
start: 0, end: 'max'
```

`refreshPriority` does **not** fix this — the spacers are absent during every
refresh regardless of order. This one is easy to ship because it looks correct
until a pin is added later, and the symptom (a bar that saturates early) reads
as a styling bug rather than a measurement one.

### 7 · Create triggers in page order

Refresh runs in creation order. When you can't create top-to-bottom (async
sections, route transitions), set `refreshPriority` — lowest number for the
section highest on the page. Wrong order corrupts pin spacing.

### 8 · A transformed ancestor breaks every pin — check before pinning

Pinning uses `position: fixed`. Any ancestor with `transform`, `filter`,
`perspective`, `backdrop-filter`, `will-change: transform`, `contain:
paint/layout`, or `container-type` creates a containing block and fixed
positioning resolves against it instead of the viewport.

Nothing throws. `pin: true` is reported, a `.pin-spacer` appears, and the
section scrolls away anyway while the scrub keeps running. An **identity**
transform (`matrix(1,0,0,1,0,0)`) from a page-fade class is enough to cause it.

Walk the ancestor chain before building a pinned beat. Remove the property, or
set `pinType: 'transform'`. Then assert the pin actually held — during the range
the stage's `getBoundingClientRect().top` must stay near 0, not track scroll.

### 9 · Never animate the pinned element

Pin a wrapper; animate its children. Animating the pinned element itself fights
the transform ScrollTrigger applies to hold it in place.

---

## Performance

Animate **`transform` and `opacity` only**. Both composite on the GPU without
reflow.

| Cheap | Costly — never on scroll |
|---|---|
| `x`, `y`, `xPercent`, `yPercent` | `top`, `left`, `margin` |
| `scale`, `rotation` | `width`, `height` |
| `opacity` | `box-shadow`, `filter: blur()` on large areas |
| `backgroundColor` (repaint, no reflow) | anything triggering layout |

- `will-change: transform` on **actively animating** elements only. Applied
  broadly it exhausts compositor memory and makes things slower.
- `force3D: true` on the heaviest movers.
- Debounce anything expensive in `onUpdate` — it fires every frame while
  scrubbing.
- Lazy-load below-fold images, but **eagerly preload frame sequences** — a
  lazily-loaded sequence stutters on first scroll.

---

## Accessibility

Non-negotiable. A motion-heavy site that ignores this is broken for the people
most affected by it.

```js
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (reduce) {
  gsap.set('[data-reveal]', { opacity: 1, y: 0, clearProps: 'transform' });
  // no Lenis, no pinning, no scrubs — jump straight to end states
} else {
  buildMotion();
}
```

Also:
- Every scroll-revealed element must be reachable and readable **without**
  scripting — set final states in CSS, animate *from* them.
- Content behind a scrub must exist in the DOM for screen readers, not be
  painted only to canvas. For an image-sequence hero, put the real headline in
  the DOM over the canvas.
- Keyboard scrolling must work. Lenis handles this; verify it.
- Never trap scroll. A pin that cannot be escaped by keyboard is a defect.

---

## Responsive

Use `gsap.matchMedia()` — it handles setup *and* teardown per breakpoint.

```js
const mm = gsap.matchMedia();

mm.add('(min-width: 768px)', () => {
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#s', pin: true, scrub: 1 } });
  tl.to('.thing', { yPercent: -50 });
  return () => { /* optional extra cleanup */ };
});

mm.add('(max-width: 767px)', () => {
  gsap.from('.thing', {
    opacity: 0, y: 30,
    scrollTrigger: { trigger: '#s', start: 'top 80%' },
  });
});
```

**Default to not pinning below 768px.** Pinning on a phone competes with browser
chrome that grows and shrinks during scroll, which recalculates viewport height
mid-animation and makes pins jump. Fade instead — every source that builds this
well does the same thing.

---

## React / Next.js

```jsx
import { useGSAP } from '@gsap/react';

useGSAP(() => {
  gsap.timeline({ scrollTrigger: { trigger: ref.current, pin: true, scrub: 1 } })
      .to('.child', { yPercent: -40 });
}, { scope: ref });        // auto-reverts on unmount
```

- `useGSAP()` from `@gsap/react`, not bare `useEffect` — cleanup is the entire
  problem in React.
- `{ scope: ref }` so selectors resolve inside the component.
- Next.js App Router: mark the component `'use client'`.
- Under StrictMode, effects run twice in dev; `useGSAP` handles it, manual
  `useEffect` does not.

---

## Debugging checklist

| Symptom | Cause |
|---|---|
| Animation never fires | Trigger element has no height, or was created before it existed |
| Fires at the wrong depth | Stale positions — `refresh()` after fonts/images |
| Pin jumps / jitters | Second rAF loop for Lenis, or pinning on mobile |
| Pin reports created but does nothing | `transform`/`filter`/`contain` on an ancestor breaks `position: fixed` — use `pinType: 'transform'` |
| Page ignores the wheel / feels laggy | Smooth-scroll library hijacking scroll — drop Lenis, or lower `duration` |
| `window.scrollTo` has no effect | Same cause; treat as a defect, not a test-harness quirk |
| Sections overlap | Two pinned ranges overlapping, or `pinSpacing: false` |
| Scrub feels laggy | An ease other than `none` |
| Works, then breaks on resize | Missing `invalidateOnRefresh` on functional start/end |
| Breaks on route change | ScrollTriggers not killed |

Keep `markers: true` on while building. **Remove every one before shipping** —
grep the source for `markers` in Phase 6.
