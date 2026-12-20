// All coordinates use the 440 pt artboard. Reanimated runs these on the UI thread.
export const cells = [0, 1, 2, 3, 4, 5] as const;
export const colors = [
  '#d34bda',
  '#be4ce5',
  '#a34cf0',
  '#884bf2',
  '#704af1',
  '#5449eb',
];
export const ROW = 391,
  CENTER = 565,
  PITCH = 65.5;
export const times = {
  fold: 1420,
  enter: 880,
  wait: 410,
  bend: 780,
  spin: 1650,
  open: 560,
};

export function unit(x: number) {
  'worklet';
  return Math.min(1, Math.max(0, x));
}
export function smooth(x: number) {
  'worklet';
  const t = unit(x);
  return t * t * (3 - 2 * t);
}
export function lerp(a: number, b: number, p: number) {
  'worklet';
  return a + (b - a) * p;
}
export function cleanCode(text: string) {
  return text.replace(/[^0-9]/g, '').slice(0, 6);
}

// Increase the curvature of a single row. Pitch becomes arc length, so the
// distance between adjacent centres remains continuous even near a flat line.
export function pose(
  i: number,
  entry: number,
  bend: number,
  spin: number,
  close: number,
) {
  'worklet';
  const n = i - 2.5;
  const t = unit((entry - i * 0.069) / 0.655);
  const fly = 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2;
  const step = (bend * Math.PI) / 3;
  const radius =
    lerp(PITCH, (78 * Math.PI) / 3, bend) / Math.max(step, 0.00001);
  const a = n * step;
  const x = step < 0.00001 ? n * PITCH : radius * Math.sin(a);
  const y = radius * (1 - Math.cos(a)) + (CENTER - ROW - 78) * bend ** 2.5;
  const theta = ((spin + close * 65) * Math.PI) / 180;
  const shrink = 1 - 0.72 * close;
  return {
    x:
      (x * Math.cos(theta) - (y - CENTER + ROW) * Math.sin(theta)) *
      shrink *
      fly,
    y: lerp(
      164,
      CENTER +
        (x * Math.sin(theta) + (y - CENTER + ROW) * Math.cos(theta)) * shrink,
      fly,
    ),
    rotation:
      (a * 180) / Math.PI + 51 * bend + spin + close * 65 + 16 * n * (1 - fly),
    scale: (0.21 + fly * 0.79) * (1 - close * 0.25),
    opacity: smooth(t * 3) * (1 - smooth((close - 0.56) / 0.44)),
  };
}
