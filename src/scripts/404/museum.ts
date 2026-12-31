// Bauhaus 404: the gallery after hours. The three cut-paper figures hang from a mobile, a spotlight wanders over
// them and throws their shadows on the wall, and the red fragment keeps falling off and being put back.
import { loadImage, startScene, type Box } from './scene';
import grain from '../../assets/grain.png?url';

const [INK, PAPER, RED, BLUE, YELLOW] = ['#141414', '#f2ede4', '#ea4b35', '#1e4fa6', '#f4c12b'];

const FOUR_LEFT = new Path2D('M20 200L130 30H170V200ZM20 186H210V226H20ZM120 30H170V280H120Z');
const FOUR_RIGHT = new Path2D('M430 200L540 30H580V200ZM430 186H620V226H430ZM530 30H580V240H530Z');
const ZERO = new Path2D('M185 150a125 125 0 1 0 250 0a125 125 0 1 0-250 0ZM252 150a58 58 0 1 1 116 0a58 58 0 1 1-116 0Z');
const DOT = new Path2D('M341 88a14 14 0 1 0 28 0a14 14 0 1 0-28 0Z');

// Where each figure's thread is tied, and how it swings. In the 620×300 box the still artwork uses.
const PIECES = [
  { x: 135, y: 30, period: 7, phase: 0, paint: (c: CanvasRenderingContext2D, fill?: string) => fillPath(c, FOUR_LEFT, fill ?? BLUE) },
  {
    x: 310,
    y: 25,
    period: 9,
    phase: 2,
    paint: (c: CanvasRenderingContext2D, fill?: string) => {
      fillPath(c, ZERO, fill ?? YELLOW);
      if (!fill) fillPath(c, DOT, RED);
    },
  },
  { x: 555, y: 30, period: 8, phase: 4, paint: (c: CanvasRenderingContext2D, fill?: string) => fillPath(c, FOUR_RIGHT, fill ?? RED) },
];

function fillPath(c: CanvasRenderingContext2D, path: Path2D, fill: string) {
  c.fillStyle = fill;
  // The zero's inner circle is a hole.
  c.fill(path, 'evenodd');
  // Overlapping parts of a four would cancel out under evenodd.
  if (path !== ZERO) c.fill(path);
}

const CYCLE = 11;

/** How far down the fragment is (0 hanging, 1 on the floor) and how far it has turned, t seconds in. */
function fragment(t: number) {
  const at = t % CYCLE;
  if (at < 5) return { drop: 0, turn: 0.24 + Math.sin(at * 9) * (at > 4 ? 0.12 : 0), alpha: 1 };
  if (at < 9.5) {
    const fall = (at - 5) / 0.75;
    // Falls, then one small bounce.
    const drop = fall < 1 ? fall * fall : 1 - Math.max(0, Math.sin(Math.min(1, (fall - 1) * 2) * Math.PI)) * 0.08;
    return { drop, turn: 0.24 + Math.min(fall, 1) * 2.9, alpha: at > 9 ? (9.5 - at) * 2 : 1 };
  }
  return { drop: 0, turn: 0.24, alpha: Math.min(1, (at - 9.5) * 1.5) };
}

startScene('museum', 7.5, async (canvas) => {
  const c = canvas.getContext('2d')!;
  const noise = c.createPattern(await loadImage(grain), 'repeat')!;
  let size = { width: 0, height: 0 };
  let art = { x: 0, y: 0, s: 1 };
  let floor = 0;

  return {
    resize(width: number, height: number, box: Box) {
      size = { width, height };
      const s = Math.min(box.w / 660, box.h / 460);
      art = { s, x: box.x + box.w / 2 - 310 * s, y: box.y + box.h / 2 - 170 * s };
      floor = art.y + 370 * s;
    },
    draw(t) {
      const { width, height } = size;
      const { x, y, s } = art;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#26231f';
      c.fillRect(0, 0, width, height);
      c.fillStyle = '#3a2e22';
      c.fillRect(0, floor, width, height - floor);
      // Floorboards running toward us.
      c.strokeStyle = 'rgb(0 0 0 / 0.3)';
      c.lineWidth = 1.5;
      for (let i = -14; i <= 14; i++) {
        c.beginPath();
        c.moveTo(x + 310 * s + i * 90 * s, floor);
        c.lineTo(x + 310 * s + i * 260 * s, height);
        c.stroke();
      }
      c.fillStyle = 'rgb(242 237 228 / 0.12)';
      c.fillRect(0, floor - 2, width, 2);

      const aim = x + (310 + Math.sin(t * 0.35) * 210) * s;
      const lamp = x + 310 * s;

      // The mobile: a bar hung from the ceiling, and a thread to each figure.
      const tilt = Math.sin(t * 0.5) * 6;
      const ties = PIECES.map((p, i) => ({ x: p.x, y: -62 + (i - 1) * tilt }));
      const poses = PIECES.map((p, i) => {
        const swing = Math.sin((t * Math.PI * 2) / p.period + p.phase) * 0.045;
        const length = p.y - ties[i].y;
        return { swing, length, tie: ties[i], piece: p };
      });
      const place = (pose: (typeof poses)[number], dx: number, dy: number) => {
        c.setTransform(s, 0, 0, s, x + dx, y + dy);
        c.translate(pose.tie.x, pose.tie.y);
        c.rotate(pose.swing);
        c.translate(-pose.piece.x, -pose.tie.y);
      };
      // Shadows fall away from the light.
      const lean = ((x + 310 * s - aim) / s) * 0.14;
      for (const pose of poses) {
        place(pose, lean * s, 22 * s);
        pose.piece.paint(c, 'rgb(0 0 0 / 0.34)');
      }

      c.setTransform(s, 0, 0, s, x, y);
      c.strokeStyle = '#a9a398';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(310, -y / s);
      c.lineTo(310, ties[1].y);
      c.moveTo(ties[0].x, ties[0].y);
      c.lineTo(ties[1].x, ties[1].y);
      c.lineTo(ties[2].x, ties[2].y);
      c.stroke();

      for (const pose of poses) {
        place(pose, 0, 0);
        c.strokeStyle = '#a9a398';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(pose.piece.x, pose.tie.y);
        c.lineTo(pose.piece.x, pose.piece.y + 4);
        c.stroke();
        pose.piece.paint(c);
      }

      const { drop, turn, alpha } = fragment(t);
      c.setTransform(s, 0, 0, s, x, y);
      c.globalAlpha = alpha;
      c.translate(565, 265 + drop * 93);
      c.rotate(turn);
      c.fillStyle = RED;
      c.fillRect(-25, -15, 50, 30);
      c.globalAlpha = 1;

      // The beam, its pool on the floor, and the dark around them.
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'lighter';
      const beam = c.createLinearGradient(0, 0, 0, floor);
      beam.addColorStop(0, 'rgb(255 236 190 / 0.16)');
      beam.addColorStop(1, 'rgb(255 236 190 / 0.04)');
      c.fillStyle = beam;
      for (const spread of [1, 0.78, 0.56]) {
        c.beginPath();
        c.moveTo(lamp - 14 * s, 0);
        c.lineTo(lamp + 14 * s, 0);
        c.lineTo(aim + 190 * s * spread, floor + 24 * s);
        c.lineTo(aim - 190 * s * spread, floor + 24 * s);
        c.fill();
      }
      c.fillStyle = 'rgb(255 236 190 / 0.05)';
      for (const spread of [1, 0.8, 0.6]) {
        c.beginPath();
        c.ellipse(aim, floor + 24 * s, 200 * s * spread, 26 * s * spread, 0, 0, Math.PI * 2);
        c.fill();
      }
      // Dust drifting through the beam.
      for (let i = 0; i < 46; i++) {
        const depth = (i * 0.618 + t * 0.008 * (1 + (i % 3))) % 1;
        const mid = lamp + (aim - lamp) * depth;
        const dust = mid + Math.sin(t * 0.3 + i * 7) * 150 * s * depth * ((i * 0.414) % 1);
        c.fillStyle = `rgb(255 240 210 / ${(0.12 + 0.2 * Math.abs(Math.sin(t * 0.7 + i))).toFixed(2)})`;
        c.fillRect(dust, depth * floor, 2, 2);
      }
      c.globalCompositeOperation = 'source-over';
      const reach = 520 * s;
      const dark = c.createRadialGradient(aim, y + 150 * s, reach * 0.25, aim, y + 150 * s, reach * 1.5);
      dark.addColorStop(0, 'rgb(0 0 0 / 0)');
      dark.addColorStop(1, `${INK}c4`);
      c.fillStyle = dark;
      c.fillRect(0, 0, width, height);
      c.fillStyle = noise;
      c.fillRect(0, 0, width, height);
      // A thin paper rule where the lamp hangs.
      c.fillStyle = PAPER;
      c.fillRect(lamp - 16 * s, 0, 32 * s, 5 * s);
    },
  };
});
