// Bees theme, Thoughts tile: pollen lifts off the daisies on hover or focus, while the wind moves them.
// Loaded only under this theme (bees-theme.ts). Nothing moves with reduced motion.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rand = (min: number, max: number) => min + Math.random() * (max - min);

document.querySelectorAll<HTMLElement>('.tile .bees-art[data-bees="thoughts"]').forEach((art) => {
  const tile = art.closest<HTMLElement>('.tile')!;
  const flowers = art.querySelectorAll<HTMLElement>('.flower');
  let timer: ReturnType<typeof setInterval> | undefined;
  let lull: ReturnType<typeof setTimeout> | undefined;

  // One grain from a flower head, floating up and to the side until it fades.
  const puff = () => {
    const flower = flowers[Math.floor(Math.random() * flowers.length)];
    const size = rand(1.5, 3.5);
    const grain = document.createElement('span');
    Object.assign(grain.style, {
      position: 'absolute',
      // The head sits at the top of each daisy.
      left: `${flower.offsetLeft + flower.offsetWidth * rand(0.3, 0.7)}px`,
      top: `${flower.offsetTop + flower.offsetHeight * rand(0.08, 0.22)}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '50%',
      background: '#e4cd8c',
      pointerEvents: 'none',
    });
    art.append(grain);
    const x = rand(-50, 30);
    const y = rand(-100, -35);
    grain.animate(
      [
        { translate: '0 0', opacity: 0 },
        { translate: `${x * 0.25}px ${y * 0.4}px`, opacity: 0.7, offset: 0.2 },
        { translate: `${x * 0.5 + rand(-14, 14)}px ${y * 0.75}px`, opacity: 0.5, offset: 0.65 },
        { translate: `${x}px ${y}px`, opacity: 0 },
      ],
      { duration: rand(1600, 2800), easing: 'ease-out', fill: 'both' },
    ).onfinish = () => grain.remove();
  };

  const stop = () => {
    clearInterval(timer);
    clearTimeout(lull);
    timer = undefined;
  };
  const start = () => {
    if (timer !== undefined || calm.matches || document.documentElement.dataset.siteTheme !== 'bees') return;
    // A first burst as the flowers are brushed, then a steady drift.
    for (let i = 0; i < 6; i++) puff();
    timer = setInterval(puff, 170);
  };
  // The wind is the daisies' sway (bees-hover.css); the small one is the last to settle. No new pollen half a
  // second after that.
  art.addEventListener('animationend', (event) => {
    if ((event.target as Element).classList.contains('flower-small')) lull = setTimeout(() => clearInterval(timer), 500);
  });
  tile.addEventListener('pointerenter', start);
  tile.addEventListener('focus', start);
  tile.addEventListener('pointerleave', stop);
  tile.addEventListener('blur', stop);
  if (tile.matches(':hover, :focus-visible')) start();
});

export {};
