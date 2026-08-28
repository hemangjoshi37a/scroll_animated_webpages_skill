/** All copy and asset paths. Change text here, never in motion code. */
export const content = {
  brand: 'Halo',
  hero: {
    title: 'Halo',
    claim: 'Light that knows the room.',
    cta: 'Pre-order',
    sequence: { dir: '/frames/hero', count: 48, pad: 3, ext: 'webp' },
  },
  statement: 'A single ring, tuned to the hour you are working in.',
  features: [
    { n: '01', title: 'Adaptive warmth', body: '2700K at midnight, 5000K at noon. It reads the light around it and meets you there.' },
    { n: '02', title: 'Zero flicker', body: 'DC-driven at every brightness, so long sessions stay easy on the eyes.' },
    { n: '03', title: 'Twelve-hour cell', body: 'Lift it off the base and it keeps going for a full working day.' },
  ],
  specs: [
    { k: 'Output', v: '380 lm' }, { k: 'Range', v: '2700–5000 K' },
    { k: 'Power', v: '9 W' },     { k: 'Body', v: 'Anodised aluminium' },
    { k: 'Cell', v: '12 h' },     { k: 'Weight', v: '1.4 kg' },
  ],
  buy: { title: 'Ship it to your desk.', sub: 'First run, limited. £180.', cta: 'Pre-order' },
} as const;
