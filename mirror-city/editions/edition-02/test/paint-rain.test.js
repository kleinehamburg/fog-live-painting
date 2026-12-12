import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createPaintRainState, samplePaintRain } from '../public/paint-rain.js';

test('paint rain is deterministic and dense', () => {
  const a = createPaintRainState(42);
  const b = createPaintRainState(42);
  assert.deepEqual(a, b);
  assert.ok(a.drops.length >= 220);
  assert.ok(a.drops.some((drop) => drop.delay > 0.2));
  assert.ok(a.drops.every((drop) => drop.landAt > drop.delay));
});

test('rain progresses from drips to full cover', () => {
  const state = createPaintRainState(42);
  assert.equal(samplePaintRain(state, 0.1).phase, 'drizzle');
  const downpour = samplePaintRain(state, 0.55);
  assert.equal(downpour.phase, 'downpour');
  assert.ok(downpour.wetSpreads.length > 0);
  assert.ok(downpour.splashDots.length > 0);
  assert.ok(samplePaintRain(state, 0.92).coverOpacity >= 0.98);
});

test('reduced motion uses color fields without splashes', () => {
  const sample = samplePaintRain(createPaintRainState(42), 0.5, { reducedMotion: true });
  assert.equal(sample.phase, 'flow');
  assert.equal(sample.splashes.length, 0);
  assert.equal(sample.splashDots.length, 0);
});

test('paint cover is formed by many medium pools rather than giant blocks', async () => {
  const state = createPaintRainState(42);
  assert.ok(state.coverPools.length >= 140);
  assert.ok(state.coverPools.every((pool) => pool.radius <= 72));
  const source = await readFile(new URL('../public/paint-rain.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /const fields =/);
  assert.doesNotMatch(source, /fillRect\(0, 0, 1920, 1080\)/);
});
