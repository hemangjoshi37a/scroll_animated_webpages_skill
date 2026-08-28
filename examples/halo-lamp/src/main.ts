import './styles/base.css';
import { content } from './content';
import { initSmoothScroll, refreshWhenReady, prefersReduced } from './motion';
import { buildBeats, settleStaticStates, preloadSequence, buildProgress } from './motion/beats';

const app = document.querySelector<HTMLDivElement>('#app')!;

app.innerHTML = `
  <div class="progress" aria-hidden="true"></div>
  <div class="counter" aria-hidden="true">00</div>

  <section id="hero" data-beat="hero" data-theme-bg="#08080a" data-theme-fg="#f4f4f5">
    <canvas id="seq" aria-hidden="true"></canvas>
    <div class="hero-copy">
      <h1>${content.hero.title}</h1>
      <p class="claim">${content.hero.claim}</p>
      <a class="cta" href="#buy">${content.hero.cta}</a>
    </div>
  </section>

  <section id="statement" data-beat="statement" data-theme-bg="#f4f4f5" data-theme-fg="#08080a">
    <h2 class="statement-h">${content.statement}</h2>
  </section>

  <section id="features" data-beat="features" data-theme-bg="#08080a" data-theme-fg="#f4f4f5">
    ${content.features.map((f) => `
      <article class="card">
        <span class="n">${f.n}</span>
        <h3>${f.title}</h3>
        <p>${f.body}</p>
      </article>`).join('')}
  </section>

  <section id="specs" data-beat="specs" data-theme-bg="#08080a" data-theme-fg="#f4f4f5">
    <h2 data-reveal>Specifications</h2>
    <dl>
      ${content.specs.map((s) => `
        <div data-reveal><dt>${s.k}</dt><dd>${s.v}</dd></div>`).join('')}
    </dl>
  </section>

  <section id="buy" data-beat="buy" data-theme-bg="#ff8a2a" data-theme-fg="#0a0a0a">
    <div>
      <h2 data-reveal>${content.buy.title}</h2>
      <p data-reveal>${content.buy.sub}</p>
      <a class="cta solid" href="#buy" data-reveal>${content.buy.cta}</a>
    </div>
  </section>
`;

initSmoothScroll();

// Preload every frame before building the scrub, or the first pass stutters.
await preloadSequence();

if (prefersReduced) settleStaticStates();
else buildBeats();

buildProgress();          // last: needs the pinned page height
await refreshWhenReady();
