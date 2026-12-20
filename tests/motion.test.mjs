import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cells, pose, cleanCode, CENTER, ROW, PITCH } from '../src/motion.ts';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, [a, b].join(' vs '));
test('Input preserves initial zero and accepts formatted paste', () => {
  assert.equal(cleanCode('09 08-10x5'), '090810');
  assert.equal(cleanCode('a'), '');
});
test('All six cells start hidden at the seal and settle in one row', () => {
  for (const i of cells) {
    const a = pose(i, 0, 0, 0, 0),
      b = pose(i, 1, 0, 0, 0);
    near(a.opacity, 0);
    near(a.x, 0);
    near(a.y, 164);
    near(b.x, (i - 2.5) * PITCH);
    near(b.y, ROW);
    near(b.opacity, 1);
  }
});
test('All rotations stay on a 78pt orbit and each neighbouring pair is 60° apart', () => {
  for (let spin = 0; spin <= 360; spin += 3) {
    const ring = cells.map((i) => pose(i, 1, 1, spin, 0));
    ring.forEach((v, i) => {
      const w = ring[(i + 1) % 6];
      near(Math.hypot(v.x, v.y - CENTER), 78);
      near(Math.hypot(v.x - w.x, v.y - w.y), 78);
    });
  }
});
test('No discontinuity at loop boundary or visible petal after badge forms', () => {
  for (const i of cells) {
    for (let k = 0; k <= 100; k++) {
      const p = k / 100;
      const a = pose(i, 1, p, 0, 0),
        b = pose(i, 1, p, 360, 0);
      near(a.x, b.x);
      near(a.y, b.y);
    }
    near(pose(i, 1, 1, 360, 1).opacity, 0);
  }
});
