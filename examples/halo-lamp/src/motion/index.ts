import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);
export { gsap, ScrollTrigger, SplitText };

// Bundlers keep these module-local, so a verifier driving the page from outside
// sees no triggers at all. Expose them in dev only.
if (import.meta.env.DEV) {
  (window as any).gsap = gsap;
  (window as any).ScrollTrigger = ScrollTrigger;
}

export const prefersReduced =
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initSmoothScroll() {
  if (prefersReduced) return null;
  const lenis = new Lenis({ duration: 1.1, smoothWheel: true });

  // ONE loop. Never add a separate requestAnimationFrame for Lenis.
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000)); // seconds -> ms
  gsap.ticker.lagSmoothing(0);

  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href')!;
      if (id.length > 1) { e.preventDefault(); lenis.scrollTo(id); }
    });
  });

  if (import.meta.env.DEV) (window as any).lenis = lenis;
  return lenis;
}

export async function refreshWhenReady() {
  await document.fonts.ready;
  await Promise.all([...document.images]
    .filter((i) => !i.complete).map((i) => i.decode().catch(() => {})));
  ScrollTrigger.refresh();
}
