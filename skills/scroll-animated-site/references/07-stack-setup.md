# Phase 4 — Stack Setup

## Choosing

**Default: Vite + vanilla TypeScript.** No framework lifecycle to fight, instant
HMR, smallest bundle. ScrollTrigger bugs in React are overwhelmingly cleanup
bugs — not having a component lifecycle removes the whole class of them.

Use **React/Next** when the user asks for it, or the site needs routing, a CMS,
or existing components. Then `useGSAP()` is mandatory.

---

## Vite + vanilla (default)

```bash
npm create vite@latest . -- --template vanilla-ts
npm install
npm install gsap          # add `lenis` ONLY if the user asked for smooth scroll
```

```
src/
  main.ts          # entry: content → DOM → motion
  content.ts       # ALL copy and asset paths — the only file a client edits
  motion/
    index.ts       # boot: GSAP wiring, reduced-motion gate (+ Lenis only if opted in)
    beats/         # one file per beat in the Score
  styles/
    base.css       # reset, tokens, typography
    sections.css
public/
  frames/hero/     # 001.webp …
  fonts/
scroll-score.json
DECISIONS.md
```

### `src/motion/index.ts` — the runtime

This file is the same in every build. Get it right once.

```ts
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

export const prefersReduced =
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Native scroll is the default. Everything below runs without it.


/** Refresh only once layout has genuinely settled. */
export async function refreshWhenReady() {
  await document.fonts.ready;
  await Promise.all(
    [...document.images]
      .filter((img) => !img.complete)
      .map((img) => img.decode().catch(() => {})),
  );
  ScrollTrigger.refresh();
}

export function killAll() {
  ScrollTrigger.getAll().forEach((t) => t.kill());
}
```

### `src/motion/smooth.ts` — OPT-IN, only if the user asked for smooth scroll

Do not add this file by default. Lenis replaces the browser's scroll with its own
animated position; when it feels even slightly off, the entire page reads as
broken, and that judgement arrives before anyone notices the animation you built.
Native scroll plus `scrub` already feels cinematic.

Add it only on an explicit request for smooth/inertial scrolling — and if the
user then says the page "feels weird" or "laggy", delete this file first, before
touching anything else.

```ts
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { prefersReduced } from './index';

export function initSmoothScroll() {
  if (prefersReduced) return null;

  // Keep duration low. Above ~1.2 the page stops answering the wheel.
  const lenis = new Lenis({ duration: 0.9, smoothWheel: true });

  // ONE loop. Never add a separate requestAnimationFrame for Lenis.
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));   // seconds → ms
  gsap.ticker.lagSmoothing(0);

  // Route in-page anchors through Lenis, or they fight it
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href')!;
      if (id.length > 1) { e.preventDefault(); lenis.scrollTo(id); }
    });
  });

  if (import.meta.env.DEV) (window as any).lenis = lenis;  // for verification
  return lenis;
}
```

### `src/main.ts`

```ts
import './styles/base.css';
import { refreshWhenReady, prefersReduced } from './motion';
import { buildBeats, settleStaticStates } from './motion/beats';

// Native scroll — nothing to initialise. If (and only if) the user asked for
// smooth scroll, add: import { initSmoothScroll } from './motion/smooth';
//                    initSmoothScroll();

if (prefersReduced) {
  settleStaticStates();     // jump every element to its final state
} else {
  buildBeats();
}

refreshWhenReady();
```

Reduced motion is decided **once, at boot** — not checked inside each beat.

---

## React / Next.js

```bash
npm install gsap @gsap/react     # add `lenis` ONLY if the user asked for smooth scroll
```

```tsx
'use client';
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function PinnedBeat() {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    gsap.timeline({
      scrollTrigger: {
        trigger: root.current, start: 'top top', end: '+=200%',
        pin: true, scrub: 1, invalidateOnRefresh: true,
      },
    }).to('.layer', { yPercent: -40, ease: 'none' });
  }, { scope: root });     // reverts on unmount, survives StrictMode

  return <section ref={root}>…</section>;
}
```

Smooth scroll goes in a single client provider at the root — never per-component,
or you get several Lenis instances fighting.

---

## CSS foundation

```css
:root {
  --bg: #08080a; --fg: #f4f4f5; --muted: #8a8a94; --accent: #ff4d17;
  --step--1: clamp(.83rem, .8rem + .15vw, .94rem);
  --step-0:  clamp(1rem, .95rem + .25vw, 1.19rem);
  --step-3:  clamp(2.1rem, 1.6rem + 2.5vw, 4.2rem);
  --step-5:  clamp(3.5rem, 2.2rem + 6.5vw, 9rem);
}

*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0; background: var(--bg); color: var(--fg);
  font-family: var(--font-body), system-ui, sans-serif;
  overflow-x: hidden;              /* parallax insurance */
  -webkit-font-smoothing: antialiased;
}

/* Final states in CSS; animate FROM them. Content survives a JS failure. */
[data-reveal] { opacity: 0; transform: translateY(40px); }

@media (prefers-reduced-motion: reduce) {
  [data-reveal] { opacity: 1; transform: none; }
  *, *::before, *::after {
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Fluid type with `clamp()` matters more here than on a static page: pinned beats
are composed against viewport height, and a headline that wraps differently at an
unexpected width will break the composition you verified.

---

## Content separation

```ts
// src/content.ts
export const content = {
  brand: 'Aurora',
  hero:  { title: 'Sound, rebuilt.', sub: '42 hours. No noise.', cta: 'Pre-order' },
  features: [
    { title: 'Adaptive ANC', body: '…' },
    { title: '42-hour battery', body: '…' },
  ],
  contact: { email: 'hi@aurora.com', socials: [ … ] },
} as const;
```

Every string and asset path lives here. The client changes copy without touching
motion code — and you can restructure a beat without hunting for text.

---

## Deploy

Static output; any host works.

```bash
npm run build          # → dist/
npx vercel deploy --prod        # or: netlify deploy --prod --dir=dist
```

Before deploying: `markers` removed, `console.log` removed, assets in budget,
Phase 6 clean.
