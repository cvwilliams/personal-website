// Bees 404: the apiary at dusk. Lightning bugs hover in a loose "404" above the hives, drifting a little and
// flashing, each in its own time. The still frame (reduced motion) shows them all evenly lit, in place.
import { loadImage, startScene, type Box } from './scene';
import hives from '../../assets/bees/hives.svg?url';

const [FOREST, MEADOW] = ['#14301f', '#0c2014'];

/** A repeatable scatter from 0 to 1, so the bugs keep their places from visit to visit. */
const rand = (n: number) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;

/** As few places as will still read as "404": one at each corner and just enough between, evenly spaced. */
const four = (x: number) =>
  [
    // Diagonal, down from the top.
    [90, 0],
    [67, 31],
    [45, 62],
    [22, 93],
    [0, 124],
    // Crossbar.
    [30, 124],
    [60, 124],
    [90, 124],
    [125, 124],
    // Upright.
    [90, 31],
    [90, 62],
    [90, 93],
    [90, 152],
    [90, 180],
  ].map(([px, py]) => [x + px, py]);

const zero = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2 - Math.PI / 2;
  return [222 + 52 * Math.cos(a), 90 + 90 * Math.sin(a)];
});

/** Each place nudged, with its bug's own tilt, size and timing. */
function scatter() {
  return [...four(-18), ...zero, ...four(338)].map(([x, y], i) => ({
    x: x + (rand(i) - 0.5) * 5,
    y: y + (rand(i + 101) - 0.5) * 5,
    tilt: (rand(i + 202) - 0.5) * 2.2,
    size: 1 + rand(i + 303) * 0.25,
    period: 6 + rand(i + 404) * 5,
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
        // A slow, gentle swell and fade, then a long wait at a steady dim glow.
        const beat = ((t / spot.period + spot.phase) % 1) * spot.period;
        const flash = beat < 3.6 ? Math.sin((beat / 3.6) * Math.PI) ** 2 : 0;
        const lit = 0.75 + (0.5 + 0.4 * flash - 0.75) * ease;
        const size = s * spot.size;
        // A small wander around its place: two slow waves each way, so the path never quite repeats.
        const turn = spot.phase * Math.PI * 2;
        const dx = (Math.sin(t * 0.9 + turn) * 2.5 + Math.sin(t * 2.1 + turn * 3)) * ease;
        const dy = (Math.cos(t * 1.1 + turn * 2) * 2.5 + Math.sin(t * 2.6 + turn)) * ease;
        c.setTransform(size, 0, 0, size, x + (spot.x + dx) * s, y + (spot.y + dy) * s);
        c.globalAlpha = lit;
        // The halo swells a little with the flash.
        const reach = (glow.width / s) * (1 + 0.2 * flash * ease);
        c.drawImage(glow, -reach / 2, -reach / 2 + 0.6, reach, reach);
        c.globalAlpha = 1;
        c.rotate(spot.tilt + dx * 0.05);
        bug(c, lit);
      }
    },
  };
});
