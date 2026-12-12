import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planInkCity } from '../public/ink-city-planner.js';
import { createDissolveState, deriveReinterpretSeed, sampleDissolve } from '../public/dissolve.js';

const demoV3 = JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url)));
const inkScene = planInkCity(demoV3);

test('ink dissolve contains wet-edge bleed, paper fiber and fireworks', () => {
  const state = createDissolveState(inkScene);
  assert.ok(state.inkBleeds.length >= 12);
  assert.ok(state.inkDrops.length >= 80);
  assert.ok(state.fiberStrands.length >= 20);
  assert.ok(state.bursts.length >= 6);
  const bloom = sampleDissolve(state, 0.55);
  assert.equal(bloom.phase, 'ink-bloom');
});

test('same story and replay index derive the same seed', () => {
  assert.equal(deriveReinterpretSeed(100, 0, 'technology'), deriveReinterpretSeed(100, 0, 'technology'));
  assert.notEqual(deriveReinterpretSeed(100, 0, 'technology'), deriveReinterpretSeed(100, 1, 'technology'));
});

test('reduced motion uses fade phases without particle bursts', () => {
  const sample = sampleDissolve(createDissolveState(inkScene), 0.5, { reducedMotion: true });
  assert.equal(sample.bursts.length, 0);
  assert.equal(sample.phase, 'fade');
});

test('firework renderer has no destructive blast language', async () => {
  const source = await readFile(new URL('../public/fireworks-renderer.js', import.meta.url), 'utf8');
  assert.match(source, /fireworks/i);
  assert.match(source, /inkDrops/i);
  assert.doesNotMatch(source, /fireball|blast[- ]wave|rubble/i);
});
