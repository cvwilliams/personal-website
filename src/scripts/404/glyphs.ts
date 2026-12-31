// The number 404 as three pen strokes in a 445×180 box, sewn by sewing.ts and spelled in lightning bugs by apiary.ts.
const four = (x: number) => [
  [x + 90, 180],
  [x + 90, 0],
  [x, 120],
  [x + 125, 120],
];

const zero = Array.from({ length: 41 }, (_, i) => {
  const a = (i / 40) * Math.PI * 2 - Math.PI / 2;
  return [230 + 55 * Math.cos(a), 90 + 90 * Math.sin(a)];
});

export const GLYPHS = [four(0), zero, four(320)];
