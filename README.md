<div align="center">

# scroll-animated-site

**A Claude Code skill that takes a topic and a subject and ships a complete,
browser-verified scroll-animated website.**

The pinned, scrubbed, Apple-product-reveal genre — built end to end, without
handing the work back half-done.

[![Claude Code](https://img.shields.io/badge/Claude_Code-Skill-D97757?style=for-the-badge&logo=anthropic&logoColor=white)](https://claude.com/claude-code)
[![GSAP](https://img.shields.io/badge/GSAP-3.13+_(free)-88CE02?style=for-the-badge&logo=greensock&logoColor=black)](https://gsap.com)
[![Playwright](https://img.shields.io/badge/Verified_with-Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)](https://playwright.dev)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](./LICENSE)

<img src="docs/screenshots/hero-scrub.webp" alt="The hero image-sequence scrub: the lamp rotates upright and its ring ignites as you scroll, while the copy hands off from the product name to the claim" width="100%">

<sub>One pinned beat, three scroll positions. Forty-eight WebP frames scrubbed on
canvas — 0.45 MB total.</sub>

</div>

---

## Why this exists

There are already good GSAP skills for AI agents. They are **reference
material**: they teach an agent the correct API. This is a **pipeline**. It adds
the three things reference material cannot:

- **A discovery wizard** — two or three rounds of questions that establish who
  the site is for (person / product / company / event / cause) and what the
  scroll is actually *doing*, then closes and stops asking.
- **A Scroll Score** — `scroll-score.json`, a blueprint that budgets scroll
  distance across beats *before* any code is written. Scroll distance is the one
  finite resource these pages compete for; deciding it globally is what keeps a
  page from feeling either rushed or endless.
- **Real-browser verification** — scroll animation cannot be verified by reading
  code. Phase 6 drives Playwright across two viewports and seven scroll depths,
  screenshots every stop, and fails on pin collapse, dead triggers, missing
  frames, overflow, or a broken reduced-motion path. Then it fixes and re-runs.

> That last phase is not decoration. Building the reference example surfaced
> **seven real defects** — and **four of them passed every automated check** and
> were caught only by looking at the screenshots.

## Pipeline

```
1 DISCOVER  wizard, 2–3 question rounds          [interactive]
2 SCORE     compile scroll-score.json            [autonomous]
3 ASSETS    generate/collect images + sequences  [autonomous]
4 SCAFFOLD  project + motion runtime             [autonomous]
5 BUILD     implement every beat                 [autonomous]
6 VERIFY    drive a real browser, fix, repeat    [autonomous]
```

Only Phase 1 talks to you. After the wizard closes, assumptions go to
`DECISIONS.md` rather than back to you as questions.

## Install

Two commands in Claude Code — no clone, no file copying:

```
/plugin marketplace add hemangjoshi37a/scroll_animated_webpages_skill
/plugin install scroll-animated-site@scroll-animated-site
```

Then just ask for what you want:

> Build me a scroll-animated site for my ceramics studio.

<details>
<summary>Other ways to install</summary>

**Manual** — copy the skill into your skills directory:

```bash
git clone https://github.com/hemangjoshi37a/scroll_animated_webpages_skill
cp -r scroll_animated_webpages_skill/skills/scroll-animated-site ~/.claude/skills/
```

**Per-project** — commit it into the repo it builds for:

```bash
mkdir -p .claude/skills
cp -r /path/to/scroll_animated_webpages_skill/skills/scroll-animated-site .claude/skills/
```

Skills hot-load — no restart needed. **Updating:** `/plugin marketplace update
scroll-animated-site`, or `git pull` and re-copy for a manual install.

</details>

### Requirements

| | |
|---|---|
| **Required** | Node 18+, the `playwright` MCP server (Phase 6 verification) |
| **Recommended** | `ffmpeg` for frame sequences (`webp` package optional — ffmpeg's `libwebp` is used as a fallback) |
| **Optional** | an image-generation MCP server for Phase 3 asset generation |

Without the optional pieces the pipeline still runs — it asks for assets in the
wizard instead of generating them. Without Playwright, Phase 6 cannot run, and
the skill says so rather than claiming an unverified page works.

## The example build

[`examples/halo-lamp`](./examples/halo-lamp) is a complete product page produced
by running the pipeline end to end. 54.8 kB gzipped JS, 1.8 MB transferred,
verified at desktop and mobile.

<table>
<tr>
<td width="50%"><img src="docs/screenshots/statement.webp" alt="Statement section: a headline assembling word by word out of a line mask on a light background"><br><sub><b>text-reveal</b> — SplitText words rising out of a line mask</sub></td>
<td width="50%"><img src="docs/screenshots/features.webp" alt="Feature cards stacking and scaling beneath one another as the page scrolls"><br><sub><b>sticky-stack</b> — cards stacking and scaling</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/specs.webp" alt="Specifications grid revealing in a stagger"><br><sub><b>reveal-on-enter</b> — batched and staggered</sub></td>
<td width="50%"><img src="docs/screenshots/buy.webp" alt="Final call-to-action section on a solid orange background"><br><sub><b>theme-morph</b> — background carrying the arc</sub></td>
</tr>
</table>

<div align="center">
<img src="docs/screenshots/mobile-pair.webp" alt="The same page at 390px wide: hero and specifications, both in a single column with pinning disabled" width="62%">

<sub>390 px. Pinning is disabled below 768 px — mobile browser chrome resizes the
viewport mid-scroll and makes pins jump.</sub>
</div>

```bash
cd examples/halo-lamp && npm install && npm run dev
```

## The 12 patterns

| Pattern | Use it for |
|---|---|
| `reveal-on-enter` | Section entrances, card grids |
| `text-reveal` | Headlines, pull quotes (SplitText, masked) |
| `pin-scrub` | The core "wow" moment — pinned stage, scrubbed timeline |
| `parallax-layers` | Depth: backgrounds, foreground props |
| `media-scrub-sequence` | Apple-style product reveal (canvas + frames) |
| `media-scrub-video` | The same effect from a video file (`currentTime`) |
| `horizontal-scroll` | Portfolios, galleries, timelines |
| `mask-reveal` | An image opening up to swallow the viewport |
| `sticky-stack` | Feature lists, stacking cards |
| `scroll-progress` | Progress bars, counters, indicators |
| `theme-morph` | Background/colour shifting between sections |
| `snap-sections` | Deck-like, one-section-per-scroll pages |

## MCP tools it orchestrates

| Tool | Used for |
|---|---|
| `playwright` | Phase 6 — navigate, resize, scroll, screenshot, console, network |
| `image-gen-mcp` | Phase 3 — product renders, sequence keyframes, textures |
| `stealth-browser-mcp` | Optional — CDP inspection of a reference site's motion |

Playwright is the only one required; the pipeline degrades gracefully without
the others.

## Contents

```
skills/scroll-animated-site/
  SKILL.md                      the orchestrator
  references/
    01-discovery-wizard.md      question bank, branch by branch
    02-scroll-score.md          blueprint schema + scroll budgeting
    03-pattern-library.md       12 patterns, copy-ready
    04-gsap-rules.md            the nine rules that break builds
    05-asset-pipeline.md        AI render → video → frames → WebP
    06-verification.md          the browser loop and check list
    07-stack-setup.md           Vite / Next scaffolds, motion runtime
    08-failure-modes.md         failures that pass every automated check
  scripts/
    make-frames.sh              video → budget-enforced WebP sequence
    optimize-video.sh           all-keyframe re-encode for scrubbing
    verify-scroll.mjs           full Playwright sweep + report.json
  assets/templates/starter.html a working, verified single-file template
examples/halo-lamp/             the reference build
```

## A few things worth knowing

**GSAP is 100% free since v3.13.** Webflow's acquisition of GreenSock released
every former Club plugin — SplitText, ScrollSmoother, MorphSVG. `npm install
gsap` gets all of it, no licence key. Verified: a plain install ships
`SplitText.js`, `ScrollSmoother.js`, `MorphSVGPlugin.js`.

**Smooth scroll is opt-in, not the default.** Lenis replaces the browser's
scroll with its own animated position, and when it feels even slightly off the
whole page reads as broken — before anyone notices the animation. Native scroll
plus `scrub` already feels cinematic. Add Lenis only when it is asked for by
name, and remove it first when a page "feels weird".

**If you do use Lenis, it must share GSAP's loop.** `lenis.on('scroll',
ScrollTrigger.update)` + `gsap.ticker.add(t => lenis.raf(t * 1000))` +
`gsap.ticker.lagSmoothing(0)`. A separate `requestAnimationFrame` for Lenis is
the root cause of nearly every jitter, drift and lag report.

**A transformed ancestor silently kills every pin.** Pinning uses `position:
fixed`; any ancestor with `transform`, `filter` or `contain` becomes its
containing block. The pin reports success and does nothing. Even an identity
`matrix(1,0,0,1,0,0)` from a page-fade class is enough. Walk the ancestors, or
set `pinType: 'transform'`.

**Verify with real input.** `window.scrollTo()` is swallowed by scroll-hijacking
libraries. If a programmatic scroll gets overridden, that is a defect report, not
a test-harness quirk — drive the page with `mouse.wheel()` instead.

**`end: 'max'`, never a measurement.** ScrollTrigger strips pin spacers while
refreshing, so any `end` that reads document height sees the *pre-pin* height —
and your progress bar saturates early by exactly the height your pins add.

## Provenance

Patterns were derived by transcribing and cross-referencing seven
scroll-animation tutorials — including a two-hour Awwwards-level masterclass and
the AI-assisted 3D product-reveal workflow — and keeping only the techniques all
of them independently agree on. API rules are reconciled against
[GreenSock's official agent skills](https://github.com/greensock/gsap-skills).

## Contact

**Hemang Joshi** — Founder, [hjLabs.in](https://hjlabs.in)

[![Email](https://img.shields.io/badge/Email-hemangjoshi37a@gmail.com-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:hemangjoshi37a@gmail.com)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Hemang_Joshi-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/hemang-joshi-046746aa)
[![YouTube](https://img.shields.io/badge/YouTube-@HemangJoshi-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@HemangJoshi)
[![WhatsApp](https://img.shields.io/badge/WhatsApp-+91_7016525813-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](https://wa.me/917016525813)
[![Telegram](https://img.shields.io/badge/Telegram-@hjlabs-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://t.me/hjlabs)

## License

MIT — see [LICENSE](./LICENSE).
