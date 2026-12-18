// Paper-craft helpers for generated graphics (slide cards). Used when a site sets theme.style to "paper".

// Small seeded random generator, so the same slide always gets the same torn edge.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** CSS clip-path polygon for a sheet of paper with deckled (uneven, hand-torn) edges.
 *  The top-right corner can be cut off for a folded corner (fold = size in px, 0 for none). */
export function deckle(w, h, seed, { amp = 5, step = 22, fold = 0 } = {}) {
  const r = rng(seed);
  const j = () => (r() - 0.5) * 2 * amp;
  const pts = [];
  for (let x = 0; x <= w - fold; x += step) pts.push([x, Math.max(0, j() + amp)]);
  if (fold) pts.push([w - fold, 0], [w, fold]);
  for (let y = fold || 0; y <= h; y += step) pts.push([w - Math.max(0, j() + amp), y]);
  for (let x = w; x >= 0; x -= step) pts.push([x, h - Math.max(0, j() + amp)]);
  for (let y = h; y >= 0; y -= step) pts.push([Math.max(0, j() + amp), y]);
  return `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;
}

// Fine paper grain as an SVG data URI (feTurbulence noise).
export const grain = (opacity = 0.08) =>
  `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .15  0 0 0 ${opacity * 6} 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`)}")`;
