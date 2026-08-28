# scroll-animated-site

A Claude Code skill that takes a topic and a subject and ships a complete,
**browser-verified** scroll-animated website — the pinned, scrubbed,
Apple-product-reveal genre — without handing the work back half-done.

## What makes it different

Existing GSAP skills are *reference material*: they teach an agent the correct
API. This one is a *pipeline*. It adds the three things reference material can't:

- **A discovery wizard** — 2–3 rounds of questions that establish who the site is
  for (person / product / company / event / cause) and what the scroll is
  actually doing, then closes and stops asking.
- **A Scroll Score** — `scroll-score.json`, a blueprint that budgets scroll
  distance across beats *before* any code is written. Scroll distance is the one
  finite resource these pages compete for; deciding it globally is what keeps a
  page from feeling either rushed or endless.
- **Real-browser verification** — scroll animations cannot be verified by reading
  code. Phase 6 drives Playwright across two viewports and seven scroll depths,
  screenshots every stop, and fails the run on pin collapse, dead triggers,
  missing frames, overflow, or a broken reduced-motion path. Then it fixes and
  re-runs.

## Pipeline

```
1 DISCOVER  wizard, 2–3 question rounds          [interactive]
2 SCORE     compile scroll-score.json            [autonomous]
3 ASSETS    generate/collect images + sequences  [autonomous]
4 SCAFFOLD  project + motion runtime             [autonomous]
5 BUILD     implement every beat                 [autonomous]
6 VERIFY    drive a real browser, fix, repeat    [autonomous]
```

## Install

In Claude Code, two commands — no clone, no file copying:

```
/plugin marketplace add hemangjoshi37a/scroll_animated_webpages_skill
/plugin install scroll-animated-site@scroll-animated-site
```

Then just ask for what you want:

> Build me a scroll-animated site for my ceramics studio.

The wizard opens, asks a couple of rounds of questions, and builds from there.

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

**Updating** — `/plugin marketplace update scroll-animated-site`, or `git pull`
and re-copy for a manual install.

</details>

### Requirements

| | |
|---|---|
| **Required** | Node 18+, the `playwright` MCP server (Phase 6 verification) |
| **Recommended** | `ffmpeg` + `webp` for frame sequences (`apt install ffmpeg webp`) |
| **Optional** | an image-generation MCP server for Phase 3 asset generation |

Without the optional pieces the pipeline still runs — it asks for assets in the
wizard instead of generating them. Without Playwright, Phase 6 cannot run, and
the skill will tell you rather than claim an unverified page works.

## MCP tools it orchestrates

| Tool | Used for |
|---|---|
| `playwright` | Phase 6 — navigate, resize, scroll, screenshot, console, network |
| `image-gen-mcp` | Phase 3 — product renders, sequence keyframes, textures |
| `stealth-browser-mcp` | Optional — CDP inspection of a reference site's motion |

Playwright is the only one that is required; the pipeline degrades gracefully
without the others (user-supplied assets, manual reference).

## Contents

```
skills/scroll-animated-site/
  SKILL.md                      the orchestrator
  references/
    01-discovery-wizard.md      question bank, branch by branch
    02-scroll-score.md          blueprint schema + scroll budgeting
    03-pattern-library.md       12 canonical patterns, copy-ready
    04-gsap-rules.md            the rules that break builds
    05-asset-pipeline.md        AI render → video → frames → WebP
    06-verification.md          the browser loop and check list
    07-stack-setup.md           Vite / Next scaffolds, motion runtime
  scripts/
    make-frames.sh              video → budget-enforced WebP sequence
    optimize-video.sh           all-keyframe re-encode for scrubbing
    verify-scroll.mjs           full Playwright sweep + report.json
  assets/templates/             working starter template
```

## The 12 patterns

`reveal-on-enter` · `text-reveal` · `pin-scrub` · `parallax-layers` ·
`media-scrub-sequence` · `media-scrub-video` · `horizontal-scroll` ·
`mask-reveal` · `sticky-stack` · `scroll-progress` · `theme-morph` ·
`snap-sections`

## Provenance

Patterns were derived by transcribing and cross-referencing seven scroll-animation
tutorials — including the 2-hour *Master Web Animations / Awwwards-Level Website*
masterclass and the AI-assisted 3D product-reveal workflow — and keeping only the
techniques all of them independently agree on. API rules are reconciled against
GreenSock's official agent skills.

Note: GSAP has been **100% free since v3.13**, including SplitText and
ScrollSmoother. `npm install gsap` gets everything.

## License

MIT
