const STEP = 100;
const LEAD = 3000; // how far ahead the corner is checked for a moment with no bee in it
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clock = () => Number(document.timeline.currentTime);
const rand = (min: number, max: number) => min + Math.random() * (max - min);

document.querySelectorAll<HTMLElement>('.bee-sky').forEach((sky) => {
  let flights: { bee: HTMLElement; points: number[][]; start: number; end: number }[] = [];
  let timer: ReturnType<typeof setInterval>;
  let next = 0;
  let heading = 0; // direction of the next bee, kept until one launches so neither side is favored
  let w = 0;
  let h = 0;
  let size = 0;

  // How far a point is from the box's bottom-right corner. The CSS mask fades bees out between 0.75 and 1,
  // so the top and left of their corner have no hard edge; the right and bottom are the edges of the tile.
  const reach = (x: number, y: number) => Math.hypot((w - x) / w, (h - y) / h);
  const visible = ([x, y]: number[]) => x < w && y < h && reach(x, y) < 0.9;

  // A route from (x, y) heading dir (1 right, -1 left), until it leaves the corner.
  const route = (x: number, y: number, dir: number) => {
    // Each bee has its own temperament: most glide, some dart and jitter.
    const erratic = Math.random() < 0.4;
    const speed = erratic ? rand(55, 105) : rand(40, 70);
    const [every, ease, climb] = erratic ? [3, 0.45, 2.2] : [8, 0.2, 1.1];
    const points: number[][] = [];
    let vx = speed;
    let vy = 0;
    let goalX = speed;
    let goalY = rand(-0.5, 0.5) * speed;
    let entered = false;
    for (let i = 0; i < 600; i++) {
      if (i % every === every - 1) {
        // goalX stays above zero, so no bee ever turns back.
        goalX = speed * (erratic ? rand(0.15, 1.8) : rand(0.3, 1.3));
        goalY = speed * rand(-climb, climb);
      }
      vx += (goalX - vx) * ease;
      vy += (goalY - vy) * ease;
      points.push([x, y, (Math.atan2(vy, vx) * 180) / Math.PI]);
      x += (dir * vx * STEP) / 1000;
      y += (vy * STEP) / 1000;
      // Over once it has been seen and is out of sight again, so it never comes back.
      entered ||= visible([x, y]);
      const out = x > w + size / 2 || y > h + size / 2 || y < -size / 2 || reach(x, y) > 1;
      if (out && (entered || i > 15)) break;
    }
    return points;
  };

  const collides = (start: number, points: number[][]) =>
    flights.some((f) =>
      points.some(([x, y], i) => {
        const other = f.points[i + (start - f.start) / STEP];
        return other && Math.hypot(x - other[0], y - other[1]) < size * 1.25;
      }),
    );

  // The first moment in [from, to] at which none of these bees is in view.
  const hole = (list: typeof flights, from: number, to: number) => {
    for (let t = from; t <= to; t += STEP) {
      if (!list.some((f) => visible(f.points[(t - f.start) / STEP] ?? [w, h]))) return t;
    }
  };

  const launch = (now: number, dir: number, inside: boolean, empty?: number) => {
    // Rightward bees fade in from the upper left; leftward ones fly in from beyond the right edge.
    const angle = rand(0.1, 0.7);
    let x = dir > 0 ? w - w * Math.cos(angle) : w + size / 2;
    let y = dir > 0 ? h - h * Math.sin(angle) : rand(0.35, 0.85) * h;
    if (inside) {
      x = rand(0.5, 0.75) * w;
      y = rand(0.5, 0.75) * h;
    } else if (Math.random() < 0.3) {
      x = rand(0.4, 0.8) * w;
      y = h + size / 2;
    }
    const points = route(x, y, dir);
    // It has to come into view promptly, so it can take over from the others.
    const seen = points.findIndex(visible);
    if (seen < 0 || seen > 15 || collides(now, points)) return false;
    // If the corner is about to be empty, this bee must be in view when that happens.
    if (empty !== undefined && !visible(points[(empty - now) / STEP] ?? [w, h])) return false;
    const end = now + points.length * STEP;
    // A third bee fills the last slot, so the three must keep the corner occupied until one of them is done.
    if (flights.length === 2) {
      const all = [...flights, { bee: sky, points, start: now, end }];
      if (hole(all, now, Math.min(...all.map((f) => f.end)) + 2000) !== undefined) return false;
    }

    const bee = document.createElement('span');
    bee.className = 'sky-bee';
    bee.innerHTML = '<span class="bee-sil bee-sil-profile"></span><span class="bee bee-profile"></span>';
    bee.style.width = `${size}px`;
    sky.append(bee);
    const frames = points.map(([px, py, tilt]) => ({
      // The engraving faces left.
      transform: `translate(${(px - size / 2).toFixed(1)}px, ${(py - size / 2).toFixed(1)}px) scaleX(${-dir}) rotate(${(-tilt * 0.4).toFixed()}deg)`,
    }));
    const animation = bee.animate(frames, { duration: (points.length - 1) * STEP, fill: 'both' });
    animation.startTime = now;
    flights.push({ bee, points, start: now, end });
    return true;
  };

  const tick = () => {
    const now = Math.round(clock() / STEP) * STEP;
    flights.filter((f) => f.end <= now).forEach((f) => f.bee.remove());
    flights = flights.filter((f) => f.end > now);
    const empty = hole(flights, now, now + LEAD);
    if (flights.length < 3 && (empty !== undefined || now > next)) {
      heading ||= Math.random() < 0.5 ? -1 : 1;
      for (let i = 0; i < (empty === undefined ? 10 : 60); i++) {
        // Only an about-to-be-empty corner may settle for the other direction.
        if (launch(now, i < 30 ? heading : -heading, !flights.length, empty)) {
          heading = 0;
          next = now + rand(1000, 7000);
          break;
        }
      }
    }
  };

  // Start over whenever the theme, motion setting, box size or tab visibility changes.
  const reset = () => {
    clearInterval(timer);
    flights.forEach((f) => f.bee.remove());
    flights = [];
    w = sky.clientWidth;
    h = sky.clientHeight;
    size = Math.round(Math.min(32, Math.max(22, sky.parentElement!.clientWidth * 0.05)));
    const on = document.documentElement.dataset.siteTheme === 'bees' && !calm.matches && !document.hidden && w > 0;
    sky.parentElement!.classList.toggle('bees-flying', on);
    if (!on) return;
    next = clock() + rand(500, 3000);
    tick();
    timer = setInterval(tick, STEP * 2);
  };

  new ResizeObserver(() => {
    if (sky.clientWidth !== w || sky.clientHeight !== h) reset();
  }).observe(sky);
  new MutationObserver(reset).observe(document.documentElement, { attributeFilter: ['data-site-theme'] });
  calm.addEventListener('change', reset);
  document.addEventListener('visibilitychange', reset);
  reset();
});

// The Projects tile's bees (hive-bees.js, its URL in data-hive) are fetched on the first hover or focus. A script
// tag rather than import(), which would pull in the bundler's preload helper; a module runs only once.
const hives = document.querySelector<HTMLElement>('[data-hive]');
if (hives)
  hives.onmouseover = hives.onfocus = () =>
    hives.append(Object.assign(document.createElement('script'), { type: 'module', src: hives.dataset.hive }));

export {};
