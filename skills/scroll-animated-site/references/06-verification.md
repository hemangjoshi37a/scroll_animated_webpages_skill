# Phase 6 — Browser Verification

**Scroll animation cannot be verified by reading code.** Pins collapse, triggers
fire at the wrong depth, sequences 404 halfway through, and text lands on top of
itself — all of it only in a real browser, at a real viewport, with real assets
loaded. Code that looks correct and a page that works are different claims, and
only one of them is what was asked for.

This phase is what makes the build autonomous rather than optimistic. Do not
skip it, and do not report success without it.

---

## Setup

```bash
npm run dev &          # note the port
```

Wait for the server to actually answer before navigating — a screenshot of a
connection error is not a failed animation, but it will look like one:

```bash
until curl -sf http://localhost:5173 >/dev/null; do sleep 0.5; done
```

---

## The sweep

For each viewport — **desktop 1440×900** and **mobile 390×844** — visit these
scroll depths:

```
0%   15%   30%   50%   70%   85%   100%
```

```
mcp__playwright__browser_navigate   → http://localhost:5173
mcp__playwright__browser_resize     → 1440 × 900
mcp__playwright__browser_evaluate   → scroll + settle
mcp__playwright__browser_take_screenshot
```

Scroll and let motion settle before capturing. Scrubbed animations lag scroll by
design, so an immediate screenshot catches a half-finished frame and reads as a
bug that isn't there:

```js
// browser_evaluate
async () => {
  const target = (document.body.scrollHeight - innerHeight) * 0.5;  // the depth
  window.scrollTo({ top: target, behavior: 'instant' });
  await new Promise(r => setTimeout(r, 900));   // > scrub catch-up
  return {
    scrollY: window.scrollY,
    docHeight: document.body.scrollHeight,
    triggers: (window.ScrollTrigger?.getAll() ?? []).map(t => ({
      id: t.vars.id, progress: +t.progress.toFixed(2), active: t.isActive,
    })),
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
  };
}
```

If `window.scrollTo` is intercepted and does nothing, a smooth-scroll library
is holding the scroll position. **That is a finding, not an obstacle** — the same
grip fights a real user's wheel. Do not route around it with
`window.lenis.scrollTo(...)` and call the page verified; verify with real
`mouse.wheel()` input and question whether smooth scroll belongs here at all.

**Expose `ScrollTrigger` on `window` in dev too.** A bundler keeps it
module-local, so a verifier driving the page from outside sees *zero* triggers
and every trigger-based check silently passes against nothing — the most
dangerous kind of green result:

```ts
if (import.meta.env.DEV) {
  (window as any).gsap = gsap;
  (window as any).ScrollTrigger = ScrollTrigger;
}
```

`verify-scroll.mjs` warns when it cannot see them rather than reporting a
vacuous pass, but the fix is to expose them.

**Look at every screenshot.** The point is not that the call succeeded; it is
whether the page looks the way the Score says it should at that depth. A green
tool result on a blank page is still a broken page.

---

## What must pass

Each is a hard fail. Fix and re-verify.

### Correctness
- [ ] No console errors — `browser_console_messages`
- [ ] No GSAP/ScrollTrigger warnings
- [ ] No 404s — `browser_network_requests`
- [ ] Every frame in a sequence resolves (spot-check first, middle, last)

### Layout
- [ ] No blank or unstyled screenshot at any depth
- [ ] No pinned section overlapping the next
- [ ] No collapsed layout where a pin released
- [ ] No horizontal overflow at 390px (`overflowX` above)
- [ ] Text never overlaps text; nothing clipped mid-glyph

### Motion
- [ ] Every beat in the Score visibly happens at its depth
- [ ] Every trigger reaches `progress: 1` by 100% scroll
- [ ] Nothing invisible at the end — a reveal that never fired
- [ ] Scrub tracks scroll without visible snapping

### Assets
- [ ] Total transfer within the `05-asset-pipeline.md` budget
- [ ] Sequence preloaded before its beat begins
- [ ] Fonts loaded — no fallback-face flash in the hero screenshot

### Hygiene
- [ ] `grep -rn "markers" src/` → nothing enabled
- [ ] No `console.log`, no `TODO`, no placeholder copy
- [ ] `prefers-reduced-motion` degrades correctly (verify — see below)

### Reduced motion

Not optional, and easy to verify:

```
mcp__playwright__browser_run_code_unsafe
```
```js
const ctx = await browser.newContext({ reducedMotion: 'reduce' });
const page = await ctx.newPage();
await page.goto('http://localhost:5173');
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.screenshot({ path: 'verify/reduced-motion.png', fullPage: false });
```

All content must be visible and readable with no motion. If elements stay at
`opacity: 0`, the reduced-motion branch is missing and the page is unusable for
those users.

---

## Scripted alternative

For a full sweep in one shot, `scripts/verify-scroll.mjs` does all viewports and
depths, writes screenshots to `verify/`, and prints a pass/fail report:

```bash
node scripts/verify-scroll.mjs http://localhost:5173
```

Use MCP for interactive diagnosis of a specific bug; use the script for the
exhaustive pass. Read the screenshots either way.

---

## The fix loop

```
verify → collect failures → fix the highest-severity → re-verify
```

Up to **5 rounds**. Severity order: console errors → 404s → layout breaks →
missing motion → budget → hygiene.

Fix causes, not symptoms. Most failures map to a known cause:

| Failure | Fix |
|---|---|
| Trigger fires at wrong depth | `ScrollTrigger.refresh()` after fonts/images |
| Pin jumps or jitters | Remove the second Lenis rAF loop; unpin on mobile |
| Sections overlap | Two pinned ranges overlapping — re-budget in the Score |
| Sequence stutters | Preload all frames; check the weight budget |
| Blank at a depth | Beat never initialised — check the trigger element has height |
| Breaks after resize | Add `invalidateOnRefresh: true` |
| Horizontal overflow | A parallax `xPercent` escaping its container |
| Progress bar hits 100% early | `end` measured during refresh — use `end: 'max'` |

If a beat still fails after 5 rounds, disable it behind a flag, ship everything
else, and say exactly that in the final report. Partial delivery reported
honestly beats a broken page reported as done — but only after genuinely trying
to fix it.

---

## Reporting

End with:

1. **What was built** — sections and beats, one line each
2. **Verification** — viewports and depths swept, what passed
3. **Assumptions** — from `DECISIONS.md`, the ones worth a second look
4. **Known gaps** — anything disabled or deferred, and why
5. **How to run it** — the dev command, where content lives, how to swap assets

Never write "should work". Either it was verified, or say it wasn't.


---

## The feel gate (blocking)

Geometry proves the animation is correct. It cannot prove the page is usable.
Every failure in `08-failure-modes.md` passed its geometric assertions.

**Drive with real trusted input.** `window.scrollTo()` and synthetic `WheelEvent`s
are swallowed by scroll-hijacking libraries — use `mouse.wheel()` or real key
presses.

If a programmatic scroll gets overridden (you ask for 1744 and read back 1), that
is **not** an instrumentation quirk to work around. It means a library is holding
scroll hard enough to fight the user's wheel. Report it as a defect.

| Check | Fail condition |
|---|---|
| Three wheel notches from rest | page does not visibly move |
| Wheel notches to reach the CTA | more than ~40 |
| Pin held | `|stage.top|` >= 10 anywhere inside the pin range |
| Scrubbed media vs pin length | media completes before ~90% of the pin |
| Escape from a pin | `End` does not reach the footer |

A clean console and correct screenshots do not override this table.
