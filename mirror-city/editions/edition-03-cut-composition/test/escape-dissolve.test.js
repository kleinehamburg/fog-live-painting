import test from 'node:test';
import assert from 'node:assert/strict';
import { planEscapeDissolve, sampleEscapeDissolve } from '../public/composition/escape-dissolve.js';

const composition = {
  seed: 42,
  width: 1920,
  height: 1080,
  points: [{ id: 'p1', x: 900, y: 500, radius: 20, color: '#d6322f', ring: null, velocitySeed: 2 }],
  lines: [{ id: 'l1', points: [[200, 300], [700, 420]], width: 8, color: '#2f61a7', curve: 30, cap: 'round', velocitySeed: 3 }],
  planes: [{ id: 'a1', type: 'triangle', x: 960, y: 540, size: 180, rotation: 12, color: '#f2c84b', alpha: 0.8, stroke: '#171b27', strokeWidth: 4, points: [[900, 500], [1050, 510], [970, 640]], center: [960, 540], velocitySeed: 5 }],
  circles: [{ id: 'c1', x: 1200, y: 420, radius: 90, stroke: 8, color: '#173b8f', fill: null, alpha: 0.8, velocitySeed: 7 }],
  checkerFields: []
};

test('all elements receive independent escape vectors and leave the canvas', () => {
  const plan = planEscapeDissolve(composition);
  assert.equal(plan.elements.length, 4);
  assert.notDeepEqual(plan.elements[0].direction, plan.elements[1].direction);
  const early = sampleEscapeDissolve(plan, 0.15);
  const late = sampleEscapeDissolve(plan, 0.98);
  assert.ok(early.elements.some((element) => element.distance > 0));
  assert.ok(late.elements.every((element) => element.outside));
  assert.equal(late.remaining, 0);
});

test('reduced motion uses outward fade without rapid spin or trails', () => {
  const plan = planEscapeDissolve(composition);
  const sample = sampleEscapeDissolve(plan, 0.5, { reducedMotion: true });
  assert.ok(sample.elements.every((element) => element.rotation === 0));
  assert.ok(sample.elements.every((element) => element.trailLength === 0));
});
