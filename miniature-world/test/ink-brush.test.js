import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRng } from '../shared/deterministic.js';
import { createInkStroke, createSplatter, createWash } from '../public/ink-brush.js';

test('same seed creates identical brush strokes', () => {
  const options = { x1: 10, y1: 20, x2: 340, y2: 180, width: 18, tone: 'heavy', dryness: 0.4 };
  const a = createInkStroke(createRng(42), options);
  const b = createInkStroke(createRng(42), options);
  assert.deepEqual(a, b);
  assert.ok(a.bristles.length >= 4);
});

test('wash and splatter are bounded deterministic primitives', () => {
  const wash = createWash(createRng(7), { x: 50, y: 60, width: 200, height: 80, tone: 'wash' });
  const splatter = createSplatter(createRng(9), { x: 100, y: 100, radius: 40, count: 24 });
  assert.ok(wash.points.length >= 6);
  assert.equal(splatter.length, 24);
  assert.ok(splatter.every((dot) => Number.isFinite(dot.x) && dot.opacity > 0));
});

test('renderer uses flat ink layers and no 3D projection', async () => {
  const source = await readFile(new URL('../public/ink-renderer.js', import.meta.url), 'utf8');
  assert.match(source, /wetWash/i);
  assert.match(source, /dryBrush/i);
  assert.match(source, /flyingWhite/i);
  assert.match(source, /paper/i);
  assert.doesNotMatch(source, /projectPoint|yaw|pitch|averageDepth/);
});
