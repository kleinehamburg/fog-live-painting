import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planInkCity } from '../public/ink-city-planner.js';

const demoV3 = JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url)));

test('plans a deterministic 16:9 ink city without 3D fields', () => {
  const a = planInkCity(demoV3);
  const b = planInkCity(demoV3);
  assert.deepEqual(a, b);
  assert.deepEqual(a.canvas, { width: 1920, height: 1080 });
  assert.ok(a.waterways.length >= 2);
  assert.ok(a.roads.length >= 6);
  assert.ok(a.blocks.length >= 8);
  assert.ok(a.buildings.length >= 16);
  assert.ok(a.brushMarks.length >= 20);
  assert.ok(a.annotations.length >= 5);
  assert.ok(a.actors.length >= 24);
  const serialized = JSON.stringify(a);
  for (const forbidden of ['yaw', 'pitch', 'depth', 'corners', 'zIndex', 'projection']) {
    assert.equal(serialized.includes(forbidden), false);
  }
});

test('same report with a new seed changes composition', () => {
  const a = planInkCity(demoV3);
  const b = planInkCity({ ...demoV3, seed: demoV3.seed + 1 });
  assert.equal(a.article.title, b.article.title);
  assert.notDeepEqual(a.buildings, b.buildings);
});

test('ink grammar affects the planner', () => {
  const a = planInkCity(demoV3);
  assert.equal(a.theme.compositionBias, demoV3.theme.compositionBias);
  assert.ok(a.paper.washOpacity > 0);
  assert.ok(a.buildings.some((building) => building.role === 'hero'));
});
