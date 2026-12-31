// Bees 404: the apiary at dusk. Lightning bugs hang still in a loose "404" above the hives and flash, each in its
// own time. The still frame (reduced motion) shows them all evenly lit.
import { GLYPHS } from './glyphs';
import { loadImage, startScene, type Box } from './scene';
import hives from '../../assets/bees/hives.svg?url';

const [FOREST, MEADOW] = ['#14301f', '#0c2014'];

/** A repeatable scatter from 0 to 1, so the bugs keep their places from visit to visit. */
const rand = (n: number) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;

/** Evenly spaced places along the three figures, each nudged off the line. */
function scatter() {
  const spots: { x: number; y: number }[] = [];
  for (const stroke of GLYPHS) {
    let next = 0;
    for (let i = 1; i < stroke.length; i++) {
      const [x0, y0] = stroke[i - 1];
      const [x1, y1] = stroke[i];
      const length = Math.hypot(x1 - x0, y1 - y0);
      for (; next <= length; next += 21) {
        const x = x0 + ((x1 - x0) * next) / length;
        const y = y0 + ((y1 - y0) * next) / length;
        // Where strokes cross or close, one bug is enough.
        if (spots.every((spot) => Math.hypot(spot.x - x, spot.y - y) > 14)) spots.push({ x, y });
      }
      next -= length;
    }
  }
  return spots.map(({ x, y }, i) => ({
    x: x + (rand(i) - 0.5) * 9,
    y: y + (rand(i + 101) - 0.5) * 9,
    tilt: (rand(i + 202) - 0.5) * 2.2,
    size: 0.8 + rand(i + 303) * 0.45,
    period: 2.6 + rand(i + 404) * 2.8,
    phase: rand(i + 505),
  }));
}

/** The halo around a lit tail. */
function halo(radius: number) {
  const out = Object.assign(document.createElement('canvas'), { width: radius * 2, height: radius * 2 });
  const c = out.getContext('2d')!;
  const glow = c.createRadialGradient(radius, radius, 0, radius, radius, radius);
  glow.addColorStop(0, 'rgb(255 244 170 / 0.95)');
  glow.addColorStop(0.2, 'rgb(236 232 110 / 0.5)');
  glow.addColorStop(1, 'rgb(200 220 80 / 0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, out.width, out.height);
  return out;
}

/** One lightning bug, facing up, with its tail at the middle: wings, dark body, red collar and the lamp. */
function bug(c: CanvasRenderingContext2D, lit: number) {
  const oval = (color: string, x: number, y: number, rx: number, ry: number, turn = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    c.fill();
  };
  oval('rgb(243 238 226 / 0.3)', -3.6, -4, 2.2, 5, 0.6);
  oval('rgb(243 238 226 / 0.3)', 3.6, -4, 2.2, 5, -0.6);
  oval('#2b2a1c', 0, -4.5, 2.4, 4.4);
  oval('#b4523a', 0, -9, 2, 1.6);
  oval('#14140e', 0, -11, 1.3, 1.2);
  oval('#8d8a46', 0, 0.6, 2.3, 3);
  c.globalAlpha = lit;
  oval('#fff6b0', 0, 0.6, 2.3, 3);
  c.globalAlpha = 1;
}

startScene('apiary', 0, async (canvas) => {
  const c = canvas.getContext('2d')!;
  const hive = await loadImage(hives);
  const bugs = scatter();
  const back = document.createElement('canvas');
  let hiveImage = back;
  let glow = back;
  let art = { x: 0, y: 0, s: 1 };
  let ground = 0;

  return {
    resize(width: number, height: number, box: Box) {
      const s = Math.min(box.w / 640, box.h / 500);
      art = { s, x: box.x + box.w / 2 - 222 * s, y: box.y + box.h / 2 - 215 * s };
      ground = art.y + 405 * s;
      glow = halo(Math.round(20 * s));
      hiveImage = document.createElement('canvas');
      hiveImage.width = Math.max(1, Math.round(230 * s));
      hiveImage.height = Math.max(1, Math.round((230 * s * 732) / 831));
      hiveImage.getContext('2d')!.drawImage(hive, 0, 0, hiveImage.width, hiveImage.height);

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
    },
    draw(t) {
      const { x, y, s } = art;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(back, 0, 0);
      c.drawImage(hiveImage, x + 110 * s, ground + 18 * s - hiveImage.height);

      // The first second eases from the even still frame into flashing.
      const ease = Math.min(1, t);
      for (const spot of bugs) {
        // A soft rise and slower fade, then a dim wait. Never fully dark, so the number stays readable.
        const beat = ((t / spot.period + spot.phase) % 1) * spot.period;
        const flash = beat < 0.25 ? beat / 0.25 : Math.max(0, 1 - (beat - 0.25) / 0.9);
        const lit = 0.75 + (0.18 + 0.82 * flash - 0.75) * ease;
        const size = s * spot.size;
        c.setTransform(size, 0, 0, size, x + spot.x * s, y + spot.y * s);
        c.globalAlpha = lit;
        // The halo swells with the flash.
        const reach = (glow.width / s) * (1 + 0.7 * flash * ease);
        c.drawImage(glow, -reach / 2, -reach / 2 + 0.6, reach, reach);
        c.globalAlpha = 1;
        c.rotate(spot.tilt);
        bug(c, lit);
      }
    },
  };
});
