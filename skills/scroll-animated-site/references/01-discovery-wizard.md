# Phase 1 — The Discovery Wizard

Goal: learn enough to build autonomously, in **as few questions as possible**.
Every question you ask is a question the user has to answer; every one you skip
is an assumption you have to log. Trade deliberately.

Use `AskUserQuestion`. Batch questions — up to 4 per call — so each round is one
interaction, not four. Put your recommendation first and mark it
`(Recommended)`.

---

## Round 1 — always these two

Ask both in a single `AskUserQuestion` call.

**Q1 · "Who or what is this site for?"** — header `Subject`

| Option | Description |
|---|---|
| A person | Portfolio, personal brand, résumé, creative profile |
| A product | Physical good, app, device, tool — something to sell or launch |
| A company | Agency, studio, startup — the org itself is the subject |
| An event or cause | Conference, launch, drop, campaign, nonprofit, report |

**Q2 · "What should a visitor do by the end?"** — header `Goal`

| Option | Description |
|---|---|
| Get in touch | Hire, commission, book, contact |
| Buy or sign up | Purchase, subscribe, start a trial, pre-order |
| Understand and remember | Brand impression, a story or argument that lands |
| Register or attend | RSVP, tickets, waitlist, applications |

The subject picks the **section skeleton**; the goal picks the **final beat** and
what the whole scroll is aimed at.

---

## Round 2 — branch-specific

Pick the branch from Q1. Ask 3–4 of these in one call. Skip any the user already
answered in their opening message — re-asking what someone just told you is the
fastest way to feel like a form instead of a collaborator.

### Branch: PERSON
- **Discipline** — designer / developer / photographer / writer / founder / other
- **Proof** — what should the scroll actually show? (projects, clients, writing,
  numbers, press)
- **Presence** — is there a portrait/headshot to use, or should the site stay
  typographic and abstract?
- **Tone** — understated and editorial / bold and loud / playful / technical

Skeleton: `hero → statement → selected work → about → proof (clients, press) → contact`
Dominant pattern: `text-reveal` + `horizontal-scroll` for work.

### Branch: PRODUCT
- **Category** — physical object / app or SaaS / hardware+software / other
- **The hero moment** — what single visual should carry the top of the page?
  (the object rotating, a UI in motion, an exploded view, a lifestyle scene)
- **Assets** — do you have product photos or renders, or should they be
  generated?
- **Three things** — the three claims that most need to land

Skeleton: `hero → the moment → features → specs/proof → pricing → buy`
Dominant pattern: `media-scrub-sequence` (the classic Apple reveal) or
`media-scrub-video`. This is the branch the technique was invented for.

### Branch: COMPANY
- **What they do** — one sentence, in their words
- **Scale signals** — clients, headcount, years, markets, awards — what is worth
  showing?
- **Work** — is there case-study material, or is this a positioning site?
- **Tone** — corporate-credible / studio-cool / technical-precise

Skeleton: `hero manifesto → what we do → work → numbers → team → contact`
Dominant pattern: `pin-scrub` manifesto + `sticky-stack` services.

### Branch: EVENT / CAUSE
- **The date or the ask** — when is it, or what is the single action?
- **Lineup or evidence** — speakers, artists, agenda / statistics, testimony
- **Urgency** — is there a deadline, a countdown, a limited number?
- **Tone** — celebratory / urgent / sober and serious

Skeleton (event): `hero + date → what it is → lineup → schedule → venue → register`
Skeleton (cause): `hook → the problem → evidence → what works → act`
Dominant pattern: `parallax-layers` + `scroll-progress`; for a cause,
`theme-morph` carries the emotional arc.

---

## Round 3 — only if still ambiguous

Skip entirely when Rounds 1–2 settled it. Ask at most these three:

**Aesthetic direction** — header `Look`
- Dark cinematic — near-black, one accent, heavy type *(Recommended for product)*
- Light editorial — off-white, generous space, serif headlines
- Brutalist — high contrast, oversized type, hard edges
- Soft gradient — warm, blurred colour fields, rounded

**Motion intensity** — header `Motion`
- Cinematic — pinned scrubs, media sequences, long beats *(Recommended)*
- Balanced — some pinning, mostly reveals and parallax
- Restrained — reveals and subtle parallax only, fast to read

**Asset strategy** — header `Assets`
- Generate them — AI renders and sequences from a description *(Recommended
  when the user has nothing to hand)*
- I'll provide — the user supplies files; ask where they are
- Mixed — user provides the hero, generate the rest

---

## Closing the wizard

Close as soon as you can name all five:

1. Subject and goal
2. 4–7 sections
3. The one hero moment
4. Aesthetic direction
5. Where every asset comes from

Then say — in one short line — what you're about to build, and start. Do not ask
for approval of the plan unless the user asked to review it first. They asked for
a site, not a proposal.

**Everything you inferred rather than asked goes in `DECISIONS.md`**, one line
each, so the user can audit and correct after seeing the real page. That file is
the release valve that lets Phases 2–6 stay autonomous.
