import test from 'node:test';
import assert from 'node:assert/strict';
import { planCutDissolve, sampleCutDissolve } from '../public/paper/cut-dissolve.js';

const scene = {
  seed: 42,
  width: 1920,
  height: 1080,
  pieces: Array.from({ length: 8 }, (_, index) => ({
    id: `piece-${index}`,
    polygon: [[index * 240, 0], [(index + 1) * 240, 0], [(index + 1) * 240, 1080], [index * 240, 1080]],
    seam: { x: (index + 1) * 240, y: 0, length: 1080 },
    detachOrder: index,
    weight: 1 + index * 0.05
  }))
};

test('pieces detach in order and fall completely out of frame', () => {
  const plan = planCutDissolve(scene);
  const early = sampleCutDissolve(plan, 0.12);
  const late = sampleCutDissolve(plan, 0.98);
  assert.equal(plan.pieces.length, 8);
  assert.ok(early.pieces.some((piece) => piece.detached));
  assert.ok(early.pieces.some((piece) => !piece.detached));
  assert.ok(late.pieces.every((piece) => piece.y > 1180));
  assert.ok(late.remainingOpacity <= 0.02);
});

test('reduced motion replaces falling rotation with a short downward fade', () => {
  const plan = planCutDissolve(scene);
  const sample = sampleCutDissolve(plan, 0.5, { reducedMotion: true });
  assert.ok(sample.pieces.every((piece) => piece.rotation === 0));
  assert.ok(sample.pieces.some((piece) => piece.alpha < 1));
});
