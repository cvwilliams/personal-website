// Bees theme, Resume jars: four bees seen from above loop figure-8s over the jars, each lap a different size,
// speed and direction. Hovering or focusing the tile scatters them out of sight; they come back when it ends.
// Loaded only under this theme (bees-theme.ts). With reduced motion the bees sit still where the CSS puts them.
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const STEPS = 48;

function swarm(art: HTMLElement) {
  const sils = art.querySelectorAll<HTMLElement>('.bee-sil');
  const bees = [...art.querySelectorAll<HTMLElement>('.bee')].map((bee, i) => {
    // The wrapper covers the whole art, so its percentages are the art's: it flies, the bee inside only turns.
    const wrap = document.createElement('span');
    wrap.className = 'jar-bee';
    const parts = [sils[i], bee];
    wrap.append(...parts);
    art.append(wrap);

    let flight: Animation[] = [];
    let heading = 0;
    const lap = (start = 0) => {
      // A lap starts and ends in the middle of the eight, so sizes can change from one to the next.
      const [w, h, dir] = [rand(9, 17), rand(4, 9), Math.random() < 0.5 ? -1 : 1];
      let last: number | undefined;
      const frames = Array.from({ length: STEPS + 1 }, (_, k) => {
        const t = (k / STEPS) * Math.PI * 2;
        // The bee is drawn facing up.
        let turn = (Math.atan2(2 * h * Math.cos(2 * t), dir * w * Math.cos(t)) * 180) / Math.PI + 90;
        // Turn the short way round.
        if (last !== undefined) turn += Math.round((last - turn) / 360) * 360;
        last = turn;
        return { x: dir * w * Math.sin(t), y: h * Math.sin(2 * t), turn };
      });
      flight.forEach((a) => a.cancel());
      const timing = { duration: rand(3200, 5200), fill: 'both' as const };
      flight = [
        wrap.animate(frames.map((f) => ({ translate: `${f.x}% ${f.y}%` })), timing),
        ...parts.map((el) => el.animate(frames.map((f) => ({ transform: `translate(-50%, -50%) rotate(${f.turn}deg)` })), timing)),
      ];
      flight.forEach((a) => (a.currentTime = start * timing.duration));
      flight[0].onfinish = () => lap();
    };
    lap(Math.random());

    let away: Animation[] = [];
    const scatter = () => {
      if (away.length) {
        away.forEach((a) => (a.playbackRate = 1));
        away.forEach((a) => a.play());
        return;
      }
      flight.forEach((a) => a.pause());
      // Away from the middle of the jars, on the bee's own side.
      const box = art.getBoundingClientRect();
      const at = bee.getBoundingClientRect();
      const angle = Math.atan2(at.y - box.y - box.height * 0.6, at.x - box.x - box.width * 0.45) + rand(-0.4, 0.4);
      heading = (angle * 180) / Math.PI + 90;
      const timing = { duration: rand(550, 800), easing: 'ease-in', fill: 'forwards' as const };
      away = [
        wrap.animate(
          [
            { transform: 'none', opacity: 1 },
            { opacity: 1, offset: 0.6 },
            { transform: `translate(${Math.cos(angle) * 90}%, ${Math.sin(angle) * 90}%)`, opacity: 0 },
          ],
          timing,
        ),
        // Snap round to face the way out, and back again on the way home.
        ...parts.map((el) => {
          const facing = `translate(-50%, -50%) rotate(${heading}deg)`;
          const from = getComputedStyle(el).transform;
          return el.animate([{ transform: from }, { transform: facing, offset: 0.2 }, { transform: facing }], timing);
        }),
      ];
    };
    const gather = () => {
      if (!away.length) return;
      away.forEach((a) => a.reverse());
      away[0].onfinish = () => {
        if (away[0].playbackRate > 0) return;
        away.forEach((a) => a.cancel());
        away = [];
        flight.forEach((a) => a.play());
      };
    };
    return { scatter, gather };
  });

  const tile = art.closest<HTMLElement>('.tile, .hero');
  const scatter = () => bees.forEach((b) => b.scatter());
  const gather = () => bees.forEach((b) => b.gather());
  tile?.addEventListener('pointerenter', scatter);
  tile?.addEventListener('focus', scatter);
  tile?.addEventListener('pointerleave', gather);
  tile?.addEventListener('blur', gather);
  if (tile?.matches(':hover, :focus-visible')) scatter();
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll<HTMLElement>('.bees-art[data-bees="resume"]').forEach(swarm);
}

export {};
