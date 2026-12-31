// Bees 404: the apiary at dusk, built from the theme's engravings. Three scouts fly the figures of "404" over the
// hives, trailing the dotted flight line the theme uses, while the daisies sway and give off pollen.
import { GLYPHS } from './glyphs';
import { loadImage, startScene, type Box } from './scene';
import hives from '../../assets/bees/hives.svg?url';
import bee from '../../assets/bees/bee-dorsal-foil.svg?url';
import daisyLarge from '../../assets/bees/daisy-large.svg?url';
import daisyMedium from '../../assets/bees/daisy-medium.svg?url';
import daisySmall from '../../assets/bees/daisy-small.svg?url';

const [FOREST, MEADOW, GOLD, PAPER] = ['#14301f', '#0c2014', '#c8a862', '#f3eee2'];
const BEE_RATIO = 1252 / 1773;

// Each daisy: where it stands (fraction of the canvas width), how tall, and its drawing's width over height.
const DAISIES = [
  { art: 0, at: 0.04, tall: 300, ratio: 830 / 1660 },
  { art: 1, at: 0.11, tall: 230, ratio: 821 / 1656 },
  { art: 2, at: 0.17, tall: 130, ratio: 643 / 1020 },
  { art: 2, at: 0.52, tall: 150, ratio: 643 / 1020 },
  { art: 1, at: 0.93, tall: 270, ratio: 821 / 1656 },
  { art: 0, at: 0.985, tall: 200, ratio: 830 / 1660 },
];

/** A drawing redrawn at one size, optionally in a single color, so SVGs aren't rasterized every frame. */
function sprite(image: HTMLImageElement, width: number, height: number, color?: string) {
  const out = Object.assign(document.createElement('canvas'), { width: Math.max(1, width), height: Math.max(1, height) });
  const c = out.getContext('2d')!;
  c.drawImage(image, 0, 0, out.width, out.height);
  if (color) {
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = color;
    c.fillRect(0, 0, out.width, out.height);
  }
  return out;
}

/** Points every few units along a stroke, so a bee can be placed by distance flown. */
function walk(corners: number[][]) {
  const points: number[][] = [corners[0]];
  for (let i = 1; i < corners.length; i++) {
    const [x0, y0] = corners[i - 1];
    const [x1, y1] = corners[i];
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4);
    for (let k = 1; k <= n; k++) points.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  return points;
}

startScene('apiary', 7, async (canvas) => {
  const c = canvas.getContext('2d')!;
  const [hive, wings, ...flowers] = await Promise.all([hives, bee, daisyLarge, daisyMedium, daisySmall].map(loadImage));
  const routes = GLYPHS.map(walk);
  const back = document.createElement('canvas');
  let daisies: { image: HTMLCanvasElement; x: number; y: number }[] = [];
  let beeImage = back;
  let hiveImage = back;
  let art = { x: 0, y: 0, s: 1 };
  let ground = 0;

  return {
    resize(width: number, height: number, box: Box) {
      const s = Math.min(box.w / 640, box.h / 500);
      art = { s, x: box.x + box.w / 2 - 222 * s, y: box.y + box.h / 2 - 215 * s };
      ground = art.y + 405 * s;
      beeImage = sprite(wings, Math.round(52 * s), Math.round(52 * s * BEE_RATIO), '#e4cd8c');
      hiveImage = sprite(hive, Math.round(230 * s), Math.round((230 * s * 732) / 831));
      daisies = DAISIES.map((d) => {
        const h = Math.round(d.tall * s);
        return { image: sprite(flowers[d.art], Math.round(h * d.ratio), h, GOLD), x: d.at * width, y: ground + 70 * s };
      });

      // Sky, comb, moon and meadow only change with the size.
      back.width = width;
      back.height = height;
      const b = back.getContext('2d')!;
      b.fillStyle = FOREST;
      b.fillRect(0, 0, width, height);
      const r = 34 * s;
      b.strokeStyle = 'rgb(200 168 98 / 0.16)';
      b.lineWidth = 1;
      for (let row = 0, y = 0; y < height; row++, y += r * 1.5) {
        for (let x = (row % 2) * r * 0.866; x < width + r; x += r * 1.732) {
          const near = 1 - Math.hypot(x - width, y) / (width * 0.8);
          if (near <= 0) continue;
          b.globalAlpha = near;
          b.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k + Math.PI / 6;
            b.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
          }
          b.closePath();
          b.stroke();
        }
      }
      b.globalAlpha = 1;
      const moon = b.createRadialGradient(art.x, art.y - 40 * s, 0, art.x, art.y - 40 * s, 420 * s);
      moon.addColorStop(0, 'rgb(228 205 140 / 0.22)');
      moon.addColorStop(1, 'rgb(228 205 140 / 0)');
      b.fillStyle = moon;
      b.fillRect(0, 0, width, height);
      b.fillStyle = MEADOW;
      b.beginPath();
      b.moveTo(0, ground);
      b.bezierCurveTo(width * 0.25, ground - 46 * s, width * 0.55, ground + 30 * s, width, ground - 20 * s);
      b.lineTo(width, height);
      b.lineTo(0, height);
      b.fill();
      b.strokeStyle = 'rgb(200 168 98 / 0.4)';
      for (let i = 0; i < 420; i++) {
        const x = ((i * 0.618034) % 1) * width;
        const y = ground + ((i * 0.414214) % 1) * (height - ground);
        b.beginPath();
        b.moveTo(x, y);
        b.lineTo(x + ((i % 5) - 2) * 2 * s, y - (7 + (i % 7)) * s);
        b.stroke();
      }
    },
    draw(t) {
      const { x, y, s } = art;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(back, 0, 0);

      daisies.forEach(({ image, x: foot, y: base }, i) => {
        c.setTransform(1, 0, 0, 1, foot, base);
        c.rotate(Math.sin(t * 0.9 + i * 1.7) * 0.05);
        c.drawImage(image, -image.width / 2, -image.height);
        // Pollen lifting off the flower head.
        c.fillStyle = '#e4cd8c';
        for (let k = 0; k < 5; k++) {
          const age = (t * 0.16 + k / 5 + i * 0.13) % 1;
          c.globalAlpha = Math.sin(age * Math.PI) * 0.8;
          c.beginPath();
          c.arc(Math.sin(age * 6 + k + i) * 18 * s, -image.height * 0.88 - age * 110 * s, 2.2 * s, 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = 1;
      });

      // In front of the daisies, so a narrow screen's flowers never cover the hives.
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(hiveImage, x + 110 * s, ground + 18 * s - hiveImage.height);

      routes.forEach((route, i) => {
        c.setTransform(s, 0, 0, s, x, y);
        c.lineCap = 'round';
        c.lineWidth = 4;
        const dotted = (from: number, to: number, color: string) => {
          c.strokeStyle = color;
          c.setLineDash([0.1, 12]);
          c.beginPath();
          for (let k = from; k <= to; k++) c.lineTo(route[k][0], route[k][1]);
          c.stroke();
          c.setLineDash([]);
        };
        // The whole figure faintly, and brightly as far as the scout has flown this time.
        const flown = (t * 24 + i * 31) % (route.length + 40);
        const at = Math.min(route.length - 1, Math.floor(flown));
        dotted(0, route.length - 1, 'rgb(243 238 226 / 0.22)');
        dotted(0, at, PAPER);

        const [px, py] = route[at];
        const [qx, qy] = route[Math.max(0, at - 1)];
        const heading = at ? Math.atan2(py - qy, px - qx) : -Math.PI / 2;
        // A waggle across the line of flight. The bee is drawn facing up.
        const waggle = Math.sin(t * 14 + i * 2) * 3;
        c.translate(px - Math.sin(heading) * waggle, py + Math.cos(heading) * waggle);
        c.rotate(heading + Math.PI / 2);
        c.scale(1 / s, 1 / s);
        c.drawImage(beeImage, -beeImage.width / 2, -beeImage.height / 2);
      });

      // A few foragers drifting between the flowers.
      for (let i = 0; i < 4; i++) {
        const home = daisies[[0, 3, 4, 2][i]];
        const a = t * (0.5 + i * 0.13) + i * 2;
        const px = home.x + Math.cos(a) * 70 * s;
        const py = home.y - home.image.height * 0.95 + Math.sin(a * 2) * 26 * s;
        c.setTransform(0.6, 0, 0, 0.6, px, py);
        c.rotate(Math.atan2(2 * Math.cos(a * 2) * 26, -Math.sin(a) * 70) + Math.PI / 2);
        c.drawImage(beeImage, -beeImage.width / 2, -beeImage.height / 2);
      }
    },
  };
});
