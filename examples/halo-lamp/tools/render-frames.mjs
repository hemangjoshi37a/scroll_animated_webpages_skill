/* Renders the Halo lamp hero sequence: 48 frames of the ring igniting and the
   lamp rotating. Procedural stand-in for an AI render + video interpolation. */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const N = 48, W = 1600, H = 1000;
await mkdir('tools/raw', { recursive: true });

const page = await (await chromium.launch()).newPage({
  viewport: { width: W, height: H }, deviceScaleFactor: 1,
});

await page.setContent(`<canvas id="c" width="${W}" height="${H}"></canvas>
<style>html,body{margin:0;background:#08080a}</style>
<script>
window.draw = (t) => {                      // t: 0..1
  const c = document.getElementById('c'), x = c.getContext('2d');
  const cx = ${W}/2, cy = ${H}/2 + 40;
  x.fillStyle = '#08080a'; x.fillRect(0,0,${W},${H});

  const ease = u => u<.5 ? 4*u*u*u : 1-Math.pow(-2*u+2,3)/2;
  const glow = ease(Math.min(1, t*1.35));   // ring ignites early
  const spin = (t - .5) * 0.7;              // gentle rotation through the beat

  // floor pool of light
  const pool = x.createRadialGradient(cx, cy+250, 0, cx, cy+250, 620);
  pool.addColorStop(0, 'rgba(255,138,42,'+(0.20*glow)+')');
  pool.addColorStop(1, 'rgba(255,138,42,0)');
  x.fillStyle = pool; x.fillRect(0,0,${W},${H});

  x.save(); x.translate(cx, cy); x.rotate(spin);

  // base
  const bg = x.createLinearGradient(-90,0,90,0);
  bg.addColorStop(0,'#141418'); bg.addColorStop(.45,'#26262e'); bg.addColorStop(1,'#0e0e12');
  x.fillStyle = bg;
  x.beginPath(); x.ellipse(0, 300, 150, 26, 0, 0, 7); x.fill();
  x.fillRect(-52, 190, 104, 112);
  x.beginPath(); x.ellipse(0, 190, 52, 13, 0, 0, 7); x.fill();

  // arm
  const ag = x.createLinearGradient(-9,0,9,0);
  ag.addColorStop(0,'#5a5a66'); ag.addColorStop(.4,'#c9c9d4'); ag.addColorStop(1,'#4a4a55');
  x.fillStyle = ag; x.fillRect(-8, -110, 16, 305);

  // ring light
  const R = 190;
  x.lineWidth = 26;
  x.strokeStyle = '#1a1a20';
  x.beginPath(); x.arc(0, -170, R, 0, 7); x.stroke();

  x.shadowBlur = 90 * glow; x.shadowColor = 'rgba(255,150,60,'+glow+')';
  const rg = x.createLinearGradient(-R,-170-R,R,-170+R);
  rg.addColorStop(0, 'rgba(255,190,120,'+glow+')');
  rg.addColorStop(.5,'rgba(255,240,214,'+glow+')');
  rg.addColorStop(1, 'rgba(255,168,80,'+glow+')');
  x.strokeStyle = rg; x.lineWidth = 18;
  x.beginPath(); x.arc(0, -170, R, 0, 7); x.stroke();
  x.shadowBlur = 0;

  // inner bloom
  const bloom = x.createRadialGradient(0,-170,0,0,-170,R*1.5);
  bloom.addColorStop(0,'rgba(255,214,160,'+(0.30*glow)+')');
  bloom.addColorStop(1,'rgba(255,180,110,0)');
  x.fillStyle = bloom;
  x.beginPath(); x.arc(0,-170,R*1.5,0,7); x.fill();

  x.restore();
};
</script>`);

for (let i = 0; i < N; i++) {
  await page.evaluate((t) => window.draw(t), i / (N - 1));
  await page.locator('#c').screenshot({
    path: `tools/raw/${String(i + 1).padStart(3, '0')}.png`,
  });
}
console.log(`rendered ${N} frames -> tools/raw/`);
process.exit(0);
