// Fabric 404: free-motion embroidery. The needle stays put and the denim moves under it, stitching "404"; the
// finished piece then feeds away and it starts over. World units put the needle's tip at (0, 0).
import { loadImage, startScene, type Box } from './scene';
import denim from '../../assets/fabric/denim.webp?url';

type Point = [x: number, y: number, jump: boolean];

const STITCH = 14;
const SPEED = 14; // stitches a second
const HOLD = 4; // seconds the finished number stays under the needle
const FEED = 3; // seconds it takes to leave

function stitches() {
  const points: Point[] = [];
  const line = (corners: number[][]) => {
    points.push([corners[0][0], corners[0][1], true]);
    for (let i = 1; i < corners.length; i++) {
      const [x0, y0] = corners[i - 1];
      const [x1, y1] = corners[i];
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / STITCH);
      for (let k = 1; k <= n; k++) points.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, false]);
    }
  };
  const four = (x: number) => line([[x + 90, 180], [x + 90, 0], [x, 120], [x + 125, 120]]);
  four(0);
  line(Array.from({ length: 41 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2 - Math.PI / 2;
    return [230 + 55 * Math.cos(a), 90 + 90 * Math.sin(a)];
  }));
  four(320);
  return points;
}

const gradient = (c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colors: string[]) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
};

/**
 * A seamless tile from an even patch of the denim photo (away from the tear and creases): the strip just past the
 * right edge is faded over the left edge, then the same top to bottom.
 */
function weave(image: HTMLImageElement) {
  const [x, y, w, h, m] = [150, 150, 640, 480, 110];
  const canvas = (width: number, height: number) => Object.assign(document.createElement('canvas'), { width, height });
  const seam = (source: CanvasImageSource, sx: number, sy: number, width: number, height: number, across: boolean) => {
    const out = canvas(width, height);
    const c = out.getContext('2d')!;
    c.drawImage(source, sx, sy, width, height, 0, 0, width, height);
    const strip = canvas(across ? m : width, across ? height : m);
    const s = strip.getContext('2d')!;
    s.drawImage(source, across ? sx + width : sx, across ? sy : sy + height, strip.width, strip.height, 0, 0, strip.width, strip.height);
    s.globalCompositeOperation = 'destination-in';
    s.fillStyle = gradient(s, 0, 0, across ? m : 0, across ? 0 : m, ['#000', '#0000']);
    s.fillRect(0, 0, strip.width, strip.height);
    c.drawImage(strip, 0, 0);
    return out;
  };
  return seam(seam(image, x, y, w, h + m, true), 0, 0, w, h, false);
}

type Ctx = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;

const block = (c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: Fill) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
};

const disc = (c: Ctx, x: number, y: number, r: number, fill: Fill) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
};

const stroke = (c: Ctx, path: string, color: Fill, width: number) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(new Path2D(path));
};

/** A blurred highlight, built from faint strokes (Safari has no canvas filters). */
const soft = (c: Ctx, path: string, color: string, width: number) => {
  c.save();
  c.globalAlpha = 0.22;
  for (const spread of [2, 1.6, 1.2, 0.85, 0.5]) stroke(c, path, color, width * spread);
  c.restore();
};

/** Polished metal, lit from the upper left, across x0..x1. */
const chrome = (c: Ctx, x0: number, y0: number, x1: number, y1: number) =>
  gradient(c, x0, y0, x1, y1, ['#6b7178', '#fbfcfd', '#aab0b8', '#5d636b', '#e9ecef', '#777d85']);

const screw = (c: Ctx, x: number, y: number, r: number) => {
  disc(c, x, y + 1.5, r + 1.5, 'rgb(0 0 0 / 0.5)');
  disc(c, x, y, r, chrome(c, x - r, y - r, x + r, y + r));
  stroke(c, `M${x - r * 0.65} ${y + r * 0.35}L${x + r * 0.65} ${y - r * 0.35}`, '#34383e', r * 0.3);
};

// The head, arm and pillar, cast in one piece.
const BODY =
  'M-78 -128L-78 -372C-78 -428 -40 -452 20 -452C70 -452 100 -436 150 -434C260 -430 330 -478 470 -476' +
  'C600 -474 690 -420 694 -318C698 -220 682 -120 690 -40L704 84L528 84C540 -40 540 -150 524 -232' +
  'C514 -288 470 -312 410 -310C320 -306 210 -282 130 -292C84 -298 66 -268 66 -226L66 -128Q66 -112 50 -112L-62 -112Q-78 -112 -78 -128Z';

/** Mirrored pairs of gilt curls around (x, y). */
function scroll(c: Ctx, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  for (const side of [1, -1]) {
    c.save();
    c.scale(side, 1);
    stroke(c, 'M8 0C30 -26 66 -24 78 -4C88 14 68 28 58 16C50 6 62 -4 68 4', '#d8b25a', 2.6);
    stroke(c, 'M30 -14C44 -30 62 -34 82 -28C100 -22 110 -8 128 -10C142 -12 146 -24 136 -26C128 -27 126 -18 134 -18', '#c99f45', 1.8);
    stroke(c, 'M14 8C34 22 46 16 52 30M84 4C98 10 108 6 118 14', '#b88f3c', 1.4);
    for (const [lx, ly, turn] of [[24, 10, 0.6], [50, -22, -0.4], [96, -22, 0.2], [104, 4, 0.5]]) {
      c.fillStyle = '#e4c271';
      c.beginPath();
      c.ellipse(lx, ly, 7, 2.6, turn, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  c.beginPath();
  c.ellipse(0, 0, 11, 17, 0, 0, Math.PI * 2);
  c.fillStyle = '#8e2a22';
  c.fill();
  c.strokeStyle = '#e4c271';
  c.lineWidth = 2.4;
  c.stroke();
  disc(c, 0, 0, 4, '#e4c271');
  c.restore();
}

/** The parts of the machine that don't move. */
function machine(c: Ctx) {
  const body = new Path2D(BODY);
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // The bed's end, under the pillar: a top face and a front edge.
  c.shadowColor = 'rgb(0 0 0 / 0.6)';
  c.shadowBlur = 36;
  c.shadowOffsetY = 22;
  block(c, 418, 70, 452, 126, 30, '#0b0b0d');
  c.fillStyle = gradient(c, 0, -480, 0, 80, ['#2d2e34', '#111114', '#070709', '#141417']);
  c.fill(body);
  c.shadowColor = 'transparent';
  block(c, 418, 70, 452, 82, 30, gradient(c, 418, 70, 870, 152, ['#3b3c43', '#17181b', '#222328', '#0d0d0f']));
  stroke(c, 'M448 74L840 74', 'rgb(255 255 255 / 0.4)', 2.5);
  stroke(c, 'M436 162L852 162', 'rgb(255 255 255 / 0.14)', 2);
  stroke(c, 'M446 88H842Q852 88 852 98V128Q852 138 842 138H446Q436 138 436 128V98Q436 88 446 88Z', '#b8903f', 1.6);
  for (const x of [462, 826]) screw(c, x, 113, 9);

  // Glossy enamel: everything here stays inside the casting.
  c.save();
  c.clip(body);
  soft(c, 'M-20 -424C40 -440 90 -412 160 -410C270 -408 340 -452 470 -450C570 -448 640 -412 664 -348', 'rgb(235 240 255 / 0.55)', 17);
  soft(c, 'M-52 -356L-52 -150', 'rgb(220 228 250 / 0.38)', 13);
  soft(c, 'M576 -250C588 -150 586 -50 580 60', 'rgb(220 228 250 / 0.3)', 20);
  // Light bounced up off the denim.
  soft(c, 'M84 -290C160 -282 320 -306 410 -308C480 -306 522 -270 530 -200', 'rgb(90 130 200 / 0.55)', 12);
  // Fine pitting in the paint.
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = i % 2 ? 'rgb(255 255 255 / 0.05)' : 'rgb(0 0 0 / 0.25)';
    c.fillRect(-80 + ((i * 0.618034) % 1) * 790, -480 + ((i * 0.414214) % 1) * 570, 2.4, 2.4);
  }
  c.restore();
  c.strokeStyle = 'rgb(255 255 255 / 0.22)';
  c.lineWidth = 1.6;
  c.stroke(body);

  // Pinstripes and decals.
  stroke(c, 'M112 -408C250 -404 330 -450 466 -448C576 -446 658 -400 664 -322', '#b8903f', 2);
  stroke(c, 'M108 -316C220 -308 330 -330 420 -334C500 -334 548 -296 556 -220C566 -140 560 -40 564 40', '#b8903f', 2);
  stroke(c, 'M660 -292C664 -200 650 -110 668 40', '#b8903f', 1.4);
  scroll(c, 326, -382, 1.28);
  c.save();
  c.translate(612, -110);
  c.rotate(Math.PI / 2);
  scroll(c, 0, 0, 0.72);
  c.restore();
  for (let x = 130; x <= 500; x += 14) disc(c, x, -322 - Math.sin((x - 130) / 118) * 12, 1.8, '#c99f45');

  // Chrome faceplate on the needle end.
  c.shadowColor = 'rgb(0 0 0 / 0.6)';
  c.shadowBlur = 8;
  c.shadowOffsetY = 4;
  block(c, -92, -360, 62, 226, 28, gradient(c, -92, -360, -30, -134, ['#f4f6f8', '#9aa1aa', '#e3e6ea', '#6e747c', '#cdd1d6']));
  c.shadowColor = 'transparent';
  stroke(c, 'M-82 -332Q-61 -354 -40 -332V-162Q-61 -142 -82 -162Z', 'rgb(40 44 52 / 0.45)', 1.5);
  screw(c, -61, -330, 8);
  screw(c, -61, -164, 8);

  // Thread tension assembly.
  disc(c, 18, -292, 27, 'rgb(0 0 0 / 0.45)');
  disc(c, 16, -296, 26, chrome(c, -10, -322, 42, -270));
  disc(c, 16, -296, 17, chrome(c, 33, -279, -1, -313));
  for (let r = 14; r > 5; r -= 3) stroke(c, `M${16 - r} -296A${r} ${r} 0 1 1 ${16 + r} -296A${r} ${r} 0 1 1 ${16 - r} -296`, '#565c65', 1.3);
  screw(c, 16, -296, 6);
  // The slot the take-up lever rides in.
  block(c, -16, -414, 13, 66, 6, '#000');

  // Stitch length plate and lever on the pillar.
  block(c, 570, -10, 44, 66, 8, chrome(c, 570, -10, 614, 56));
  block(c, 589, -2, 6, 50, 3, '#1b1d21');
  for (let y = 2; y < 48; y += 8) stroke(c, `M576 ${y}H585`, '#2b2e33', 1.6);
  disc(c, 592, 20, 9, chrome(c, 583, 11, 601, 29));
  screw(c, 640, -300, 7);
  screw(c, 118, -404, 6);

  // Spool pin, felt pad and a wound spool.
  block(c, 262, -560, 7, 108, 3, chrome(c, 262, 0, 269, 0));
  block(c, 236, -462, 60, 12, 4, '#8e2a22');
  const wood = ['#a8763c', '#efd3a0', '#b58149'];
  block(c, 233, -478, 66, 17, 6, gradient(c, 233, 0, 299, 0, wood));
  block(c, 240, -540, 52, 64, 10, gradient(c, 240, 0, 292, 0, ['#7a4210', '#f6c46c', '#d0913c', '#6e3a0e']));
  for (let y = -536; y < -478; y += 4) stroke(c, `M241 ${y + 3}Q266 ${y + 6} 291 ${y}`, 'rgb(80 40 5 / 0.45)', 1.1);
  block(c, 233, -555, 66, 17, 6, gradient(c, 233, 0, 299, 0, wood));
  disc(c, 265.5, -561, 6, chrome(c, 259, -567, 272, -555));

  // Thread guides.
  for (const [x, y] of [[96, -452], [-30, -240]]) {
    screw(c, x, y + 8, 4);
    stroke(c, `M${x} ${y + 6}C${x - 10} ${y - 10} ${x + 10} ${y - 10} ${x + 2} ${y + 2}`, '#dfe3e8', 2.6);
  }
  c.restore();
}

/** Handwheel, take-up lever, needle bar, presser foot and thread. */
function moving(c: Ctx, running: boolean, t: number) {
  // 0 with the needle in the cloth, 1 at the top of its stroke.
  const up = running ? (1 - Math.cos(t * SPEED * Math.PI * 2)) / 2 : 1;
  const lift = up * 34;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Handwheel.
  c.save();
  c.translate(716, -352);
  c.shadowColor = 'rgb(0 0 0 / 0.55)';
  c.shadowBlur = 16;
  c.shadowOffsetY = 10;
  disc(c, 0, 0, 96, '#0a0a0c');
  c.shadowColor = 'transparent';
  disc(c, 0, 0, 92, chrome(c, -92, -92, 92, 92));
  disc(c, 0, 0, 76, gradient(c, -76, -76, 76, 76, ['#3a3b42', '#0b0b0d', '#25262b']));
  c.rotate(running ? t * 9 : 0.4);
  // Knurled rim.
  c.setLineDash([2.5, 6]);
  stroke(c, 'M-84 0A84 84 0 1 1 84 0A84 84 0 1 1 -84 0', 'rgb(40 44 52 / 0.7)', 11);
  c.setLineDash([]);
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3);
    stroke(c, 'M22 0C40 -6 56 -6 70 0', chrome(c, 20, -8, 72, 8), 10);
  }
  disc(c, 0, 0, 26, chrome(c, -26, -26, 26, 26));
  disc(c, 0, 0, 14, chrome(c, 14, 14, -14, -14));
  screw(c, 0, 0, 6);
  c.restore();

  // Take-up lever, rising and falling in its slot.
  const lever = -404 + (1 - up) * 46;
  stroke(c, `M-9 ${lever + 5}L-52 ${lever}`, chrome(c, -52, lever - 6, -9, lever + 10), 8);
  disc(c, -52, lever, 7, chrome(c, -59, lever - 7, -45, lever + 7));
  disc(c, -52, lever, 2.2, '#22252a');

  // Presser bar and foot, resting on the cloth.
  block(c, 22, -116, 13, 100, 3, chrome(c, 22, 0, 35, 0));
  block(c, 18, -52, 21, 18, 4, chrome(c, 18, -52, 39, -34));
  c.fillStyle = 'rgb(0 0 0 / 0.35)';
  c.beginPath();
  c.ellipse(6, 14, 34, 6, 0, 0, Math.PI * 2);
  c.fill();
  stroke(c, 'M29 -20C30 -2 22 6 8 6', chrome(c, 0, -10, 34, 10), 9);
  stroke(c, 'M8 6H-24Q-32 5 -34 -4', chrome(c, -34, -4, 8, 8), 6);

  // Needle bar, clamp and needle.
  block(c, -11, -122 - lift / 3, 15, 74 - (lift * 2) / 3, 3, chrome(c, -11, 0, 4, 0));
  const clamp = -54 - lift;
  block(c, -15, clamp, 24, 20, 5, chrome(c, -15, clamp, 9, clamp + 20));
  screw(c, -12, clamp + 10, 5);
  block(c, -5, clamp + 18, 7, 14, 2, chrome(c, -5, 0, 2, 0));
  c.fillStyle = chrome(c, -4, 0, 3, 0);
  c.beginPath();
  c.moveTo(-3, clamp + 30);
  c.lineTo(1.5, clamp + 30);
  c.lineTo(0.5, -lift);
  c.lineTo(-1, 2 - lift);
  c.fill();
  stroke(c, `M-0.6 ${-lift - 10}v5`, '#2a2d33', 1.2);

  // Thread: spool, guide, tension discs, take-up lever, down to the needle's eye.
  stroke(
    c,
    `M242 -512C200 -500 140 -470 98 -454Q50 -380 30 -316A18 18 0 0 1 2 -282Q-30 -330 -52 ${lever}Q-48 -310 -30 -238L-8 ${clamp - 6}L-1 ${-lift - 8}`,
    '#e8b866',
    2.2,
  );
  c.restore();
}

startScene('sewing', 1e-3, async (canvas) => {
  const c = canvas.getContext('2d')!;
  const tile = weave(await loadImage(denim));
  const cloth = c.createPattern(tile, 'repeat')!;
  const path = stitches();
  const sewing = path.length / SPEED;
  const cycle = sewing + HOLD + FEED;
  // The machine and its shadow are drawn once per size, not every frame.
  const still = document.createElement('canvas');
  let scale = 1;
  let needle = { x: 0, y: 0 };
  // Reduced motion shows the finished number.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  return {
    resize(width: number, height: number, box: Box) {
      scale = Math.min(box.w / 1350, box.h / 760);
      needle = { x: box.x + box.w / 2 - 200 * scale, y: box.y + box.h / 2 + 175 * scale };
      still.width = width;
      still.height = height;
      const s = still.getContext('2d')!;
      const glow = s.createRadialGradient(needle.x, needle.y, 120 * scale, needle.x, needle.y, Math.max(width, height));
      glow.addColorStop(0, 'rgb(10 20 50 / 0.15)');
      glow.addColorStop(1, 'rgb(0 0 0 / 0.65)');
      s.fillStyle = glow;
      s.fillRect(0, 0, width, height);
      s.setTransform(scale, 0, 0, scale, needle.x, needle.y);
      machine(s);
    },
    draw(t) {
      const at = calm.matches && t < 1 ? sewing : t % cycle;
      const progress = Math.min(path.length - 1, at * SPEED);
      const i = Math.floor(progress);
      const a = path[i];
      const b = path[Math.min(path.length - 1, i + 1)];
      const f = progress - i;
      const running = at < sewing;
      const fed = Math.max(0, at - sewing - HOLD) / FEED;
      const x = a[0] + (b[0] - a[0]) * f + fed * fed * (needle.x / scale + 600);
      const y = a[1] + (b[1] - a[1]) * f;

      c.setTransform(scale, 0, 0, scale, needle.x - x * scale, needle.y - y * scale);
      c.fillStyle = cloth;
      c.fillRect(x - needle.x / scale, y - needle.y / scale, canvas.width / scale, canvas.height / scale);
      c.lineCap = 'round';
      for (const [color, size, drop] of [['rgb(0 0 0 / 0.5)', 9, 4], ['#c98f3d', 7, 0], ['#ffdd9a', 2, -1]] as const) {
        c.strokeStyle = color;
        c.lineWidth = size;
        c.beginPath();
        for (let k = 1; k <= i; k++) {
          if (path[k][2]) continue;
          const [u, v] = path[k - 1];
          const [s, w] = path[k];
          const dx = (s - u) * 0.12;
          const dy = (w - v) * 0.12;
          c.moveTo(u + dx, v + dy + drop);
          c.lineTo(s - dx, w - dy + drop);
        }
        c.stroke();
      }

      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(still, 0, 0);
      c.setTransform(scale, 0, 0, scale, needle.x, needle.y);
      moving(c, running && fed === 0, t);
    },
  };
});
