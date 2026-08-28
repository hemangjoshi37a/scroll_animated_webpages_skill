#!/usr/bin/env node
/**
 * Exhaustive scroll-animation verification sweep.
 *
 *   node verify-scroll.mjs http://localhost:5173 [outDir]
 *
 * Drives a real browser across viewports and scroll depths, capturing
 * screenshots and asserting the checks in references/06-verification.md.
 * Exits non-zero when any hard check fails.
 *
 * Requires: npm i -D playwright && npx playwright install chromium
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const URL_ = process.argv[2] ?? 'http://localhost:5173';
const OUT = process.argv[3] ?? 'verify';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];
const DEPTHS = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1];
const SETTLE_MS = 900;          // must exceed the longest scrub catch-up
const BUDGET_BYTES = 6 * 1024 * 1024;

const failures = [];
const notes = [];
const fail = (m) => { failures.push(m); console.log(`  ✗ ${m}`); };
const ok = (m) => console.log(`  ✓ ${m}`);

const browser = await chromium.launch();
await mkdir(OUT, { recursive: true });

for (const vp of VIEWPORTS) {
  console.log(`\n▸ ${vp.name} (${vp.width}×${vp.height})`);
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();

  const consoleErrors = [];
  const failedRequests = [];
  let transferred = 0;

  page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error') consoleErrors.push(t);
    if (/scrolltrigger|gsap/i.test(t) && /warn|invalid|error/i.test(t)) {
      consoleErrors.push(`GSAP: ${t}`);
    }
  });
  page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => failedRequests.push(r.url()));
  page.on('response', async (r) => {
    if (r.status() >= 400) failedRequests.push(`${r.status()} ${r.url()}`);
    const len = Number(r.headers()['content-length'] ?? 0);
    if (Number.isFinite(len)) transferred += len;
  });

  try {
    await page.goto(URL_, { waitUntil: 'networkidle', timeout: 45_000 });
  } catch {
    fail(`${vp.name}: could not load ${URL_} — is the dev server running?`);
    await ctx.close();
    continue;
  }

  await page.evaluate(() => document.fonts.ready);

  const seenTriggers = new Map();

  for (const depth of DEPTHS) {
    const state = await page.evaluate(async ({ depth, settle }) => {
      const max = document.body.scrollHeight - window.innerHeight;
      const target = max * depth;
      // Lenis intercepts window.scrollTo — use it when present.
      if (window.lenis) window.lenis.scrollTo(target, { immediate: true });
      else window.scrollTo({ top: target, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, settle));

      // "Should have revealed by now" must match the reveal contract, not mere
      // intersection: a reveal at `start: 'top 85%'` has legitimately NOT fired
      // for an element poking into the bottom 15%. Using bare intersection here
      // reports those as failures and trains you to ignore real ones.
      const REVEAL_LINE = 0.8;
      const vis = [...document.querySelectorAll('[data-reveal],[data-beat]')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.top < window.innerHeight * REVEAL_LINE && r.bottom > 0;
        })
        .map((el) => ({
          id: el.id || el.dataset.beat || el.className,
          opacity: +getComputedStyle(el).opacity,
        }));

      return {
        stExposed: typeof window.ScrollTrigger !== 'undefined',
        scrollY: Math.round(window.scrollY),
        docHeight: document.body.scrollHeight,
        overflowX:
          document.documentElement.scrollWidth > window.innerWidth + 1,
        triggers: (window.ScrollTrigger?.getAll?.() ?? []).map((t) => ({
          id: t.vars.id ?? '(unnamed)',
          progress: +t.progress.toFixed(3),
          active: t.isActive,
          pinned: !!t.vars.pin,
        })),
        visible: vis,
      };
    }, { depth, settle: SETTLE_MS });

    const pct = Math.round(depth * 100);
    const shot = path.join(OUT, `${vp.name}-${String(pct).padStart(3, '0')}.png`);
    await page.screenshot({ path: shot });

    for (const t of state.triggers) {
      const prev = seenTriggers.get(t.id) ?? 0;
      seenTriggers.set(t.id, Math.max(prev, t.progress));
    }

    if (!state.stExposed && depth === 0) {
      notes.push(`${vp.name}: window.ScrollTrigger not exposed — trigger checks skipped`);
      console.log('  ! ScrollTrigger is not on window, so trigger state cannot be');
      console.log('    read. Bundlers keep it module-local; expose it in dev:');
      console.log('    if (import.meta.env.DEV) window.ScrollTrigger = ScrollTrigger;');
    }

    if (state.overflowX) fail(`${vp.name} @${pct}%: horizontal overflow`);

    const invisible = state.visible.filter((v) => v.opacity < 0.05);
    if (invisible.length && depth > 0.15) {
      fail(`${vp.name} @${pct}%: in-viewport but invisible → ` +
           invisible.map((v) => v.id).join(', '));
    }

    // Multiple simultaneously-active pins ⇒ overlapping pinned ranges.
    const activePins = state.triggers.filter((t) => t.pinned && t.active);
    if (activePins.length > 1) {
      fail(`${vp.name} @${pct}%: ${activePins.length} pins active at once → ` +
           activePins.map((t) => t.id).join(', '));
    }

    console.log(`  · ${String(pct).padStart(3)}%  y=${state.scrollY}  ` +
                `triggers=${state.triggers.length}  → ${path.basename(shot)}`);
  }

  // Every trigger should complete by the bottom of the page.
  if (seenTriggers.size === 0) {
    notes.push(`${vp.name}: no ScrollTriggers observed — completeness NOT verified`);
  }
  for (const [id, maxProgress] of seenTriggers) {
    if (maxProgress < 0.9) {
      fail(`${vp.name}: trigger "${id}" never completed (max ${maxProgress})`);
    }
  }

  if (consoleErrors.length) {
    [...new Set(consoleErrors)].slice(0, 10)
      .forEach((e) => fail(`${vp.name} console: ${e.slice(0, 160)}`));
  } else ok(`${vp.name}: no console errors`);

  if (failedRequests.length) {
    [...new Set(failedRequests)].slice(0, 10)
      .forEach((u) => fail(`${vp.name} request failed: ${u.slice(0, 160)}`));
  } else ok(`${vp.name}: no failed requests`);

  const mb = (transferred / 1048576).toFixed(2);
  if (transferred > BUDGET_BYTES) fail(`${vp.name}: ${mb} MB transferred (budget 6 MB)`);
  else ok(`${vp.name}: ${mb} MB transferred`);

  await ctx.close();
}

// Reduced motion: everything must be readable with no animation.
console.log('\n▸ prefers-reduced-motion');
{
  const ctx = await browser.newContext({
    viewport: VIEWPORTS[0], reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  try {
    await page.goto(URL_, { waitUntil: 'networkidle', timeout: 45_000 });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, 'reduced-motion.png') });

    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('[data-reveal],[data-beat]')]
        .filter((el) => +getComputedStyle(el).opacity < 0.05)
        .map((el) => el.id || el.dataset.beat || el.className)
        .slice(0, 10),
    );
    if (hidden.length) {
      fail(`reduced-motion: still hidden → ${hidden.join(', ')}`);
    } else ok('reduced-motion: all content visible');
  } catch (e) {
    fail(`reduced-motion: ${e.message}`);
  }
  await ctx.close();
}

await browser.close();

const report = {
  url: URL_, when: new Date().toISOString(),
  passed: failures.length === 0, failures, notes,
};
await writeFile(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));

console.log('\n' + '─'.repeat(60));
if (notes.length) {
  console.log('Notes (checks that could not run):');
  [...new Set(notes)].forEach((n) => console.log(`  ! ${n}`));
  console.log('');
}
if (failures.length) {
  console.log(`✗ ${failures.length} failure(s). Screenshots + report.json in ${OUT}/`);
  console.log('  Review the screenshots — some failures are only visible.');
  process.exit(1);
}
console.log(`✓ All checks passed. Screenshots in ${OUT}/`);
console.log('  Still look at them: "no errors" is not "looks right".');
