# Failure modes that pass every automated check

Each of these shipped. Each looked correct in code review, produced clean
console output, and satisfied a geometric assertion — and each produced a page
the user called broken. They are ordered by how convincingly they fake success.

---

## 1 · Smooth-scroll makes the page feel broken

**The single most damaging default in this skill's history.**

Lenis (and ScrollSmoother, and every scroll-hijacking library) replaces native
scrolling with an eased simulation. The user pushes the wheel; the page decides
when to catch up. On a trackpad it can feel pleasant. On a mouse wheel, on
Windows, on a cheap Android, or for anyone who scrolls fast to scan, it reads as
**lag** — like the page is ignoring them.

Geometry cannot detect this. Pins hold, triggers fire, progress maps 1:1, zero
console errors — and the page still feels wrong.

### The tell you will be given, and will be tempted to explain away

While verifying, you will find that `window.scrollTo()` does not work:

```
window.scrollTo(0, 1744)  →  actualScroll: 1
synthetic wheel events    →  scrollY never moves
the same call works once, then stops working
```

The temptation is to log this as "my instrumentation is fighting Lenis" and
switch to a different measuring technique. **Do not.** That is the defect
reporting itself. A library gripping scroll hard enough to override a
programmatic scroll is gripping it hard enough to fight a human's wheel. If you
cannot drive the page, neither can the user.

### Rule

**Smooth scroll is OPT-IN. Native scroll is the default.**

Add Lenis only when the user explicitly asks for smooth/inertial scrolling, and
even then verify feel (§5) before shipping. Every pattern in this skill works on
native scroll; none of them require Lenis. ScrollTrigger's `scrub` already
provides the eased, cinematic quality people actually want.

If you do add it, `duration` above ~0.8 is where "smooth" becomes "laggy".

---

## 2 · A transformed ancestor silently kills every pin

ScrollTrigger pins with `position: fixed`. **Any** ancestor carrying a
`transform`, `filter`, `perspective`, `backdrop-filter`, `will-change:
transform`, `contain: paint/layout`, or `container-type` creates a containing
block, and fixed positioning is then relative to *that*, not the viewport.

The pin does not throw. `pin: true` is reported, `.pin-spacer` is created,
`ScrollTrigger.getAll()` shows the trigger — and the section scrolls away
normally while the scrubbed animation runs on regardless.

Real case: a page whose `<main>` carried `transform: matrix(1,0,0,1,0,0)` — an
**identity** transform from a page-fade CSS class, visually a no-op. Every pin
on that page failed for weeks' worth of plausible-looking reasons.

### Preflight — run before building any pinned beat

```js
let n = pinTarget.parentElement, culprits = [];
while (n && n !== document.documentElement) {
  const cs = getComputedStyle(n);
  if ((cs.transform && cs.transform !== 'none') ||
      (cs.filter && cs.filter !== 'none') ||
      (cs.perspective && cs.perspective !== 'none') ||
      (cs.backdropFilter && cs.backdropFilter !== 'none') ||
      /transform/.test(cs.willChange) ||
      (cs.contain && /paint|layout|strict|content/.test(cs.contain)) ||
      (cs.containerType && cs.containerType !== 'normal')) culprits.push(n);
  n = n.parentElement;
}
```

If `culprits` is non-empty, either remove the property (best — often a leftover
no-op) or set `pinType: 'transform'` on the ScrollTrigger, which pins by
translating instead of fixing.

**Assert the pin actually held**, never that it was configured:

```js
// during the pin range, the stage must NOT track scroll
expect(Math.abs(stage.getBoundingClientRect().top)).toBeLessThan(10);
```

---

## 3 · Retrofitting an existing content page

Adding scroll motion to a page that already earns traffic is a different job
from building a scroll site, and the Score budget does not account for it.

- A 3,000-word product page is already ~10 viewport-heights. One pinned beat at
  `+=220%` pushes it past 14. The skill's own budget is 5–9; over 12 "feels
  like a chore". **Count the existing page height before budgeting beats.**
- A pin is dead scroll distance: the reader pushes and the page does not
  advance. Tolerable for 1–1.5 viewports on a landing page someone chose to
  experience. Hostile on a spec sheet someone is scanning to make a purchase
  decision.
- Ask whether the page's job is *impression* or *evaluation*. Someone comparing
  a capital purchase wants to scan specs and leave. Motion is friction there,
  however well executed.

**Default recommendation for a retrofit: build at a separate showcase URL and
link to it.** Keep the ranking page fast and scannable. Only convert in place
when the page has no traffic to lose *and* its job is impression, not reference.

Always take a byte-for-byte backup first and hand the user the restore command
in your final message.

---

## 4 · Media that finishes before the pin does

Mapping a 10-second video across `+=220%` leaves the last third of the pin
holding a frozen final frame while the user keeps scrolling and nothing changes.

Match pin length to media length, and assert it:

```js
// video must reach its end within a few % of the pin ending
progressWhenMediaCompletes >= 0.9
```

---

## 5 · The feel check — a blocking gate

Geometry proves the animation is *correct*. It cannot prove the page is
*usable*. Before declaring done, on desktop:

1. **Drive with real trusted input**, not `window.scrollTo` — Playwright's
   `mouse.wheel()` or real key presses. Synthetic events are swallowed by
   scroll-hijacking libraries, which is exactly the case you most need to test.
2. **Three wheel notches must move the page.** If they do not, the page is
   broken regardless of what any assertion says.
3. **Time a full read.** Wheel from top to bottom and count the notches. Over
   ~40 to reach the CTA is too long.
4. **Escape test.** From inside a pin, does `End` reach the footer? Is there any
   state the keyboard cannot leave?

If any fails, the run fails — even with a clean console and perfect screenshots.

---

## The meta-lesson

Every failure here produced **passing numbers**. Pins measured correct while
feeling broken; scrubs mapped perfectly while the page ignored the wheel.

When a measurement fights you — when you have to work around your own tooling to
get a reading — treat that friction as evidence about the product, not noise in
the test. The workaround is the bug report.
