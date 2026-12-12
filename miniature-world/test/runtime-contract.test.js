import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planInkCity } from '../public/ink-city-planner.js';
import { deriveReinterpretSeed } from '../public/dissolve.js';
import { createMirrorRuntimeContract } from '../public/runtime.js';

const demoV3 = JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url)));

test('dissolve ignores repeated activation while active', () => {
  const runtime = createMirrorRuntimeContract();
  assert.equal(runtime.activateDissolve(), true);
  assert.equal(runtime.activateDissolve(), false);
  runtime.finishDissolve();
  assert.equal(runtime.activateDissolve(), true);
});

test('same report creates a new ink composition with a new seed', () => {
  const first = planInkCity({ ...demoV3, seed: 100 });
  const second = planInkCity({ ...demoV3, seed: deriveReinterpretSeed(100, 1, demoV3.theme.id) });
  assert.equal(first.article.title, second.article.title);
  assert.notEqual(first.seed, second.seed);
  assert.notDeepEqual(first.buildings, second.buildings);
});
