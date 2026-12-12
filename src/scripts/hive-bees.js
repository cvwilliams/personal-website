// Bees theme, Projects tile: on each hover six bees fly a new route around the hives and end hidden behind a box.
// bee-sky.ts adds this file as a script on the first hover, so it costs nothing until then. It's plain
// JavaScript with no imports because it's served as it is (Tile.astro imports it with ?url, so it isn't bundled).
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rand = (spread) => (Math.random() * 2 - 1) * spread;

// Three kinds of route, in art units (200 = the art's width): in from the left side; across the top and down
// between the hives; in from the upper right. `dir` is the bee's one horizontal direction (1 is rightward).
const ROUTES = [
  { dir: 1, width: 3.5, secs: 2.8, rest: [44, 110], way: [[-55, 130], [-38, 70], [-20, 20], [4, -8], [24, 14], [33, 66]] },
  { dir: 1, width: 3, secs: 3.3, rest: [136, 124], way: [[-55, 50], [-4, -6], [38, 8], [70, -18], [88, 22], [96, 92]] },
  { dir: -1, width: 3, secs: 2.5, rest: [136, 84], way: [[214, 20], [190, -20], [166, 0], [156, -24], [146, 4], [142, 42]] },
];

function fly(tile) {
  const art = tile.querySelector('.bees-art[data-bees="projects"]');
  if (!art || calm.matches || document.documentElement.dataset.siteTheme !== 'bees') return;
  // The pointer may have left while this file was loading.
  if (!tile.matches(':hover, :focus-visible')) return;
  const unit = art.clientWidth / 200;
  const sils = art.querySelectorAll('.bee-sil');
  const flights = [];

  art.querySelectorAll('.bee').forEach((bee, i) => {
    const { dir, width, secs, rest, way } = ROUTES[i % ROUTES.length];
    // It comes to rest somewhere else on the same hive each time.
    const end = [rest[0] + rand(16), rest[1] + rand(24)];
    const points = [...way.map(([x, y]) => [x + rand(18), y + rand(18)]), end];
    // Never turn back: no waypoint may be past the one after it.
    for (let k = points.length - 2; k >= 0; k--) {
      points[k][0] = dir * Math.min(dir * points[k][0], dir * points[k + 1][0]);
    }
    // Keyframes are spaced by distance, for an even speed.
    const run = [0];
    for (let k = 1; k < points.length; k++) {
      run.push(run[k - 1] + Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]));
    }
    const frames = points.map(([x, y], k) => ({
      offset: run[k] / run[run.length - 1],
      translate: `${(x - end[0]) * unit}px ${(y - end[1]) * unit}px`,
      opacity: k ? 1 : 0,
    }));
    const timing = {
      duration: secs * 1000 * (1 + rand(0.2)),
      // The second bee of each kind sets off later.
      delay: Math.random() * 350 + (i < ROUTES.length ? 0 : 450),
      fill: 'both',
    };
    for (const el of [sils[i], bee]) {
      // The engraving faces left.
      Object.assign(el.style, { left: `${end[0] / 2}%`, top: `${end[1] / 2}%`, width: `${width}%`, scale: `${-dir} 1` });
      flights.push(el.animate(frames, timing));
    }
  });

  const stop = () => flights.forEach((flight) => flight.cancel());
  tile.addEventListener('pointerleave', stop, { once: true });
  tile.addEventListener('blur', stop, { once: true });
}

// Fly now (the hover that loaded this file) and on every hover or focus after it.
document.querySelectorAll('.tile[data-section="projects"]').forEach((tile) => {
  // This file is loaded now, so drop bee-sky.ts's handlers, which would add it again.
  tile.onmouseover = tile.onfocus = null;
  tile.addEventListener('pointerenter', () => fly(tile));
  tile.addEventListener('focus', () => fly(tile));
  fly(tile);
});

// A module, so these names stay its own.
export {};
