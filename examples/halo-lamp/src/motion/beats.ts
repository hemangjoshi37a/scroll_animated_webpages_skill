import { gsap, ScrollTrigger, SplitText } from './index';
import { content } from '../content';

const mm = gsap.matchMedia();

/** Reduced motion: jump everything to its end state, build no timelines. */
export function settleStaticStates() {
  gsap.set('[data-reveal]', { opacity: 1, y: 0, clearProps: 'transform' });
  gsap.set('#hero .hero-copy > *', { opacity: 1, y: 0 });
  drawSequenceFrame(content.hero.sequence.count - 1); // show the lit lamp
}

/* ---------- beat: hero — media-scrub-sequence ---------------------------- */
const images: HTMLImageElement[] = [];
let canvas: HTMLCanvasElement;
let ctx: CanvasRenderingContext2D;
const state = { frame: 0 };

const srcFor = (i: number) => {
  const s = content.hero.sequence;
  return `${s.dir}/${String(i).padStart(s.pad, '0')}.${s.ext}`;
};

function fit() {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  render();
}

function render() {
  const img = images[Math.round(state.frame)];
  if (!ctx || !img?.complete || !img.naturalWidth) return;
  const cw = canvas.width, ch = canvas.height;
  const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
}

function drawSequenceFrame(i: number) { state.frame = i; render(); }

export function preloadSequence(): Promise<void> {
  canvas = document.querySelector<HTMLCanvasElement>('#seq')!;
  ctx = canvas.getContext('2d')!;
  const { count } = content.hero.sequence;
  let loaded = 0;
  return new Promise((resolve) => {
    for (let i = 0; i < count; i++) {
      const img = new Image();
      img.src = srcFor(i + 1);
      const done = () => { if (++loaded === count) { fit(); resolve(); } };
      img.onload = done;
      img.onerror = done;              // never hang the page on one bad frame
      images.push(img);
    }
    window.addEventListener('resize', fit);
  });
}

function buildHero() {
  const { count } = content.hero.sequence;

  // ONE ScrollTrigger for the whole pinned stage. A second trigger on the same
  // pinned element would be measured AFTER the pin spacer displaces it, so its
  // range lands offset by exactly the pin distance and it never fires in view.
  // Everything the stage does goes on this timeline, placed by position.
  // Total timeline length is 1, so positions read as fractions of the scrub.
  const tl = gsap.timeline({
    scrollTrigger: {
      id: 'hero', trigger: '#hero', start: 'top top', end: '+=250%',
      pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true,
    },
  });

  tl.to(state, {                                  // frame index: ease MUST be none
      frame: count - 1, ease: 'none', snap: 'frame', duration: 1, onUpdate: render,
    }, 0)
    .to('#hero h1', { opacity: 0, yPercent: -40, ease: 'none', duration: 0.22 }, 0.08)
    .fromTo('#hero .claim', { opacity: 0, y: 30 },
            { opacity: 1, y: 0, ease: 'none', duration: 0.18 }, 0.34)
    .to('#hero .claim', { opacity: 0, ease: 'none', duration: 0.14 }, 0.66)
    .fromTo('#hero .cta', { opacity: 0, y: 30 },
            { opacity: 1, y: 0, ease: 'none', duration: 0.18 }, 0.78);
}

/* ---------- beat: statement — text-reveal -------------------------------- */
async function buildStatement() {
  await document.fonts.ready;                    // split against the real face
  const split = SplitText.create('.statement-h', { type: 'lines,words', linesClass: 'line' });
  gsap.from(split.words, {
    yPercent: 110, opacity: 0, duration: 1, ease: 'power4.out', stagger: 0.03,
    scrollTrigger: { id: 'statement', trigger: '#statement', start: 'top 75%' },
  });
  ScrollTrigger.refresh();
}

/* ---------- beat: features — sticky-stack -------------------------------- */
function buildFeatures() {
  const cards = gsap.utils.toArray<HTMLElement>('#features .card');
  cards.forEach((card, i) => {
    gsap.to(card, {
      scale: 1 - (cards.length - i) * 0.03,
      ease: 'none',
      scrollTrigger: {
        trigger: card, start: 'top 12vh',
        end: () => '+=' + window.innerHeight, scrub: true, invalidateOnRefresh: true,
      },
    });
  });
}

/* ---------- ambient: reveals, progress, theme ---------------------------- */
function buildReveals() {
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 85%',
    onEnter: (els) => gsap.to(els, {
      y: 0, opacity: 1, duration: 0.9, stagger: 0.08, ease: 'power3.out', overwrite: true,
    }),
    onLeaveBack: (els) => gsap.set(els, { y: 40, opacity: 0, overwrite: true }),
  });
}

function buildThemeMorph() {
  gsap.utils.toArray<HTMLElement>('[data-theme-bg]').forEach((section) => {
    ScrollTrigger.create({
      trigger: section, start: 'top 50%', end: 'bottom 50%',
      onToggle: (self) => {
        if (!self.isActive) return;
        gsap.to('body', {
          backgroundColor: section.dataset.themeBg!,
          color: section.dataset.themeFg!,
          duration: 0.6, ease: 'power2.out',
        });
      },
    });
  });
}

/** Created LAST, and end:'max' — pin spacers are absent during a refresh, so a
    measured end reports the pre-pin height and the bar saturates early. */
export function buildProgress() {
  const counter = document.querySelector('.counter')!;
  ScrollTrigger.create({
    id: 'progress', start: 0, end: 'max', invalidateOnRefresh: true,
    onUpdate: (self) => {
      gsap.set('.progress', { scaleX: self.progress });
      counter.textContent = String(Math.round(self.progress * 100)).padStart(2, '0');
    },
  });
}

export function buildBeats() {
  // Desktop: the full pinned, scrubbed experience.
  mm.add('(min-width: 768px)', () => { buildHero(); });

  // Mobile: no pinning — browser chrome resizes the viewport mid-scroll and
  // makes pins jump. Show the lit lamp and fade the copy in instead.
  mm.add('(max-width: 767px)', () => {
    drawSequenceFrame(content.hero.sequence.count - 1);
    gsap.from('#hero .hero-copy > *', {
      opacity: 0, y: 24, duration: 0.8, stagger: 0.12, ease: 'power3.out',
    });
    gsap.set('#hero .claim, #hero .cta', { opacity: 1, y: 0 });
  });

  buildStatement();
  buildFeatures();
  buildReveals();
  buildThemeMorph();
}
