# Phase 5 — Pattern Library

Twelve canonical patterns. Every scroll-driven site worth copying is a
composition of these. Each is copy-ready; adapt selectors and values to the
Score, not the structure.

All examples assume the runtime from `07-stack-setup.md` is already wired
(`gsap.registerPlugin(ScrollTrigger, SplitText)` + Lenis on GSAP's ticker).

---

## 1 · `reveal-on-enter`

The workhorse. Elements rise and fade as they enter. Use `batch` when there are
many — it coalesces callbacks into one staggered group instead of firing N
independent triggers.

```js
ScrollTrigger.batch('[data-reveal]', {
  start: 'top 85%',
  onEnter: (els) => gsap.to(els, {
    y: 0, opacity: 1, duration: 0.9, stagger: 0.12,
    ease: 'power3.out', overwrite: true,
  }),
  onLeaveBack: (els) => gsap.set(els, { y: 40, opacity: 0, overwrite: true }),
});
```

```css
[data-reveal] { opacity: 0; transform: translateY(40px); }
```

Set the "from" state in CSS, not JS, so there is no flash of finished content
before GSAP boots.

---

## 2 · `text-reveal`

Headlines that assemble from their own words. `SplitText` is free as of GSAP
3.13 — use it rather than hand-rolling span splitting.

```js
const split = SplitText.create('.headline', {
  type: 'lines,words',
  linesClass: 'line',          // the mask
});

gsap.from(split.words, {
  yPercent: 110, opacity: 0,
  duration: 1, ease: 'power4.out', stagger: 0.03,
  scrollTrigger: { trigger: '.headline', start: 'top 80%' },
});
```

```css
.line { overflow: hidden; }   /* the mask that makes words rise out of nothing */
```

**Wait for fonts before splitting** — splitting against a fallback face measures
the wrong line breaks and the mask cuts mid-glyph:

```js
await document.fonts.ready;
// …then split, then ScrollTrigger.refresh()
```

Revert before re-splitting on resize: `split.revert()`.

---

## 3 · `pin-scrub` — the core wow moment

Pin a stage, scrub a timeline across it. This is what people mean by "scroll
animation"; most other patterns are special cases of it.

```js
const tl = gsap.timeline({
  scrollTrigger: {
    trigger: '#stage',
    start: 'top top',
    end: '+=200%',        // == cost 2 in the Score
    pin: true,
    scrub: 1,             // 1s catch-up: cinematic. true = rigid.
    anticipatePin: 1,
    invalidateOnRefresh: true,
    id: 'stage',
  },
});

tl.to('.layer-back',  { scale: 1.15, ease: 'none' }, 0)
  .to('.title',       { yPercent: -60, opacity: 0, ease: 'none' }, 0)
  .from('.reveal',    { yPercent: 40, opacity: 0, ease: 'power2.out' }, 0.4);
```

**Never put a ScrollTrigger on a child tween.** It goes on the timeline. The
third argument (`0`, `0.4`) is the position — that is how beats overlap inside a
single pin instead of queuing awkwardly.

Do not animate the pinned element itself. Pin a wrapper, animate its children.

---

## 4 · `parallax-layers`

Depth from differing rates. Cheap, and it makes everything else feel intentional.

```js
gsap.utils.toArray('[data-parallax]').forEach((el) => {
  const depth = parseFloat(el.dataset.parallax) || 0.3;  // 0 = fixed, 1 = scrolls
  gsap.to(el, {
    yPercent: -100 * depth,
    ease: 'none',
    scrollTrigger: {
      trigger: el.closest('section'),
      start: 'top bottom',
      end: 'bottom top',
      scrub: true,
    },
  });
});
```

`ease: 'none'` is mandatory — an eased parallax desynchronises from the scroll
and reads as lag, not depth.

---

## 5 · `media-scrub-sequence` — the Apple product reveal

The signature effect: a frame sequence painted to canvas, its index driven by
scroll. Preload every frame first, or the effect stutters on first pass.

```js
const canvas = document.querySelector('#seq');
const ctx = canvas.getContext('2d');
const COUNT = 48;
const src = (i) => `/frames/hero/${String(i).padStart(3, '0')}.webp`;

const images = [];
let loaded = 0;
const state = { frame: 0 };

function fit() {                       // cover-fit, DPR-aware
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  render();
}

function render() {
  const img = images[Math.round(state.frame)];
  if (!img?.complete) return;
  const { width: cw, height: ch } = canvas;
  const scale = Math.max(cw / img.width, ch / img.height);
  const w = img.width * scale, h = img.height * scale;
  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
}

for (let i = 0; i < COUNT; i++) {
  const img = new Image();
  img.src = src(i + 1);
  img.onload = () => { if (++loaded === COUNT) { fit(); ScrollTrigger.refresh(); } };
  images.push(img);
}

gsap.to(state, {
  frame: COUNT - 1,
  ease: 'none',                        // mandatory — 1:1 with scroll
  snap: 'frame',
  scrollTrigger: {
    trigger: '#hero', start: 'top top', end: '+=250%',
    pin: true, scrub: 0.5, invalidateOnRefresh: true,
  },
  onUpdate: render,
});

window.addEventListener('resize', fit);
```

Budget: **36–60 frames, ≤4 MB total, 1600px wide, WebP q80.** See
`05-asset-pipeline.md` for producing them. Overrunning this budget is the usual
reason this pattern ships broken — it looks fine on the developer's machine and
takes eight seconds on a phone.

---

## 6 · `media-scrub-video`

Same effect from a video file. Fewer requests, but needs a re-encode: browsers
can only seek to keyframes, so a normal video snaps between distant frames.

```js
const video = document.querySelector('#scrubVideo');
video.pause();

video.addEventListener('loadedmetadata', () => {
  gsap.to(video, {
    currentTime: video.duration,
    ease: 'none',
    scrollTrigger: {
      trigger: '#hero', start: 'top top', end: '+=250%',
      pin: true, scrub: 1, invalidateOnRefresh: true,
    },
  });
  ScrollTrigger.refresh();
});
```

```html
<video id="scrubVideo" src="/video/hero.mp4" muted playsinline preload="auto"></video>
```

**Re-encode every frame as a keyframe first** (`-g 1`) or scrubbing looks like it
is skipping. Command in `05-asset-pipeline.md`. Prefer the canvas sequence when
the hero must be reliable on iOS, which throttles video seeking.

---

## 7 · `horizontal-scroll`

Vertical scroll moves content sideways. The idiomatic portfolio/gallery beat.

```js
const track = document.querySelector('.h-track');

const sweep = gsap.to(track, {
  x: () => -(track.scrollWidth - window.innerWidth),
  ease: 'none',                       // mandatory
  scrollTrigger: {
    trigger: '.h-section',
    pin: true,
    scrub: 1,
    start: 'top top',
    end: () => '+=' + (track.scrollWidth - window.innerWidth),
    invalidateOnRefresh: true,
  },
});

// Animate things based on horizontal position, not vertical:
gsap.from('.h-card', {
  opacity: 0, scale: 0.9, stagger: 0.1,
  scrollTrigger: {
    trigger: '.h-track',
    containerAnimation: sweep,        // required
    start: 'left 80%',
    toggleActions: 'play none none reverse',
  },
});
```

Functional `x` and `end` plus `invalidateOnRefresh` are what make this survive a
resize. `containerAnimation` triggers cannot pin or snap.

---

## 8 · `mask-reveal`

An image opens out of a shape and takes the viewport. High impact, cheap.

```js
gsap.timeline({
  scrollTrigger: {
    trigger: '#art', start: 'top top', end: 'bottom center',
    pin: true, scrub: 1.5,
  },
})
  .to('.will-fade', { opacity: 0, stagger: 0.2, ease: 'power1.inOut' })
  .to('.masked', { scale: 1.3, maskSize: '400%', maskPosition: 'center',
                   duration: 1, ease: 'power1.inOut' }, 0)
  .to('.mask-content', { opacity: 1, duration: 1 }, 0.6);
```

```css
.masked {
  mask-image: url('/mask.svg');
  mask-repeat: no-repeat;
  mask-position: center;
  mask-size: 60%;
}
```

Use `clip-path: circle()` / `inset()` instead when the mask is a simple shape —
it composites more cheaply than a mask image.

---

## 9 · `sticky-stack`

Cards that stack and scale as they pass. Pure CSS sticky does most of it; GSAP
adds the depth.

```css
.stack-card { position: sticky; top: 12vh; }
```

```js
gsap.utils.toArray('.stack-card').forEach((card, i, arr) => {
  gsap.to(card, {
    scale: 1 - (arr.length - i) * 0.03,
    yPercent: -4 * (arr.length - i),
    ease: 'none',
    scrollTrigger: {
      trigger: card,
      start: 'top 12vh',
      end: () => `+=${window.innerHeight}`,
      scrub: true,
    },
  });
});
```

CSS `position: sticky` outperforms `pin: true` for stacks and never fights pin
spacing. Reach for pinning only when you need a scrubbed timeline.

**Give cards a `min-height` near 60vh.** A sticky card stops moving once it
reaches its `top` offset, but the *section* keeps scrolling for its full
remaining height — so short cards leave a large empty void after the last one
sticks. Size the cards so a stuck card fills the viewport, drop the last card's
bottom margin, and keep the section's bottom padding small. This void is
invisible in code and obvious in a screenshot, which is exactly the class of
defect Phase 6 exists to catch.

---

## 10 · `scroll-progress`

Progress bars, counters, section indicators. Uses a standalone ScrollTrigger.

```js
ScrollTrigger.create({
  start: 0,
  end: 'max',                 // see the warning below — this must not be a function
  invalidateOnRefresh: true,
  onUpdate: (self) => {
    gsap.set('.progress-bar', { scaleX: self.progress });
    counter.textContent = String(Math.round(self.progress * 100)).padStart(2, '0');
  },
});
```

```css
.progress-bar { transform-origin: left center; transform: scaleX(0); }
```

**Use the `'max'` keyword, not a measurement.** ScrollTrigger strips every pin
spacer while it refreshes, so that it can measure natural layout, then restores
them. Any `end` that reads document height *during* a refresh —
`end: () => ScrollTrigger.maxScroll(window)`, or `trigger: document.body` with
`end: 'bottom bottom'` — therefore sees the **pre-pin** height. The bar then
reaches 100% well before the page ends, by exactly the total height your pins
add. `refreshPriority` does not fix this; `end: 'max'` does, because
ScrollTrigger resolves it after spacers are back.

---

## 11 · `theme-morph`

Background and text colour shift between sections — the effect that makes a page
feel authored rather than assembled.

```js
gsap.utils.toArray('[data-theme-bg]').forEach((section) => {
  ScrollTrigger.create({
    trigger: section,
    start: 'top 50%',
    end: 'bottom 50%',
    onToggle: (self) => {
      if (!self.isActive) return;
      gsap.to('body', {
        backgroundColor: section.dataset.themeBg,
        color: section.dataset.themeFg,
        duration: 0.6, ease: 'power2.out',
      });
    },
  });
});
```

Background-colour tweens are one of the few non-transform animations worth the
cost — they repaint but do not reflow.

**Every section must declare its own theme.** A section with no `data-theme-bg`
keeps whatever the last active trigger applied, so adding one light section
silently re-colours every section after it — and any element styled for the old
theme goes dark-on-dark. Give components that carry their own surface (cards,
overlays) an explicit `color` too, rather than letting them inherit a body
colour that is being animated underneath them.

---

## 12 · `snap-sections`

One section per scroll gesture. Use sparingly: it takes scrolling away from the
reader, and on a long page that reads as a fight.

```js
ScrollTrigger.create({
  snap: {
    snapTo: 1 / (sections.length - 1),
    duration: { min: 0.2, max: 0.6 },
    delay: 0.05,
    ease: 'power2.inOut',
  },
  trigger: '.snap-wrap',
  start: 'top top',
  end: 'bottom bottom',
});
```

Never combine with Lenis smooth scroll at high `duration` — the two easings
compound into a floaty, unresponsive feel. Lower `lenis.duration` to ~0.8 when
snapping.

---

## Composition notes

- **One pin active at a time.** Overlapping pinned ranges is the top cause of
  sections visually colliding.
- **Create triggers top-to-bottom.** If you can't, set `refreshPriority` so the
  first section on the page has the lowest number.
- **Alternate weight.** A pinned scrub followed by another pinned scrub is
  exhausting; put a fast reveal between them.
- **`invalidateOnRefresh: true`** on anything whose `start`/`end` is a function.
- **Kill on teardown** in any SPA: `ScrollTrigger.getAll().forEach(t => t.kill())`,
  or use `useGSAP()` in React.
