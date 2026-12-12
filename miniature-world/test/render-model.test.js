import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planWorld } from '../public/scene-planner.js';
import { buildDrawList, findHit, samplePath } from '../public/render-model.js';

const snapshot = JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url)));
const scene = planWorld(snapshot);
const camera = { yaw: 0, pitch: 0.55, zoom: 1, offsetX: 0, offsetY: 0 };

test('draw list includes city zones, roads, actors and the hero', () => {
  const list = buildDrawList(scene, 8, camera, 1);
  assert.ok(list.some((item) => item.kind === 'city-zone'));
  assert.ok(list.some((item) => item.kind === 'building' && item.role === 'hero'));
  assert.ok(list.some((item) => item.kind === 'road'));
  assert.ok(list.some((item) => item.kind === 'actor' && item.actor.kind === 'bus'));
  for (let index = 1; index < list.length; index += 1) {
    assert.ok(list[index - 1].depth <= list[index].depth + 0.001);
  }
});

test('findHit returns the interactive hero under the pointer', () => {
  const list = buildDrawList(scene, 8, camera, 1);
  const hero = list.find((item) => item.role === 'hero');
  const hit = findHit(list, hero.bounds.x + hero.bounds.width / 2, hero.bounds.y + hero.bounds.height / 2);
  assert.equal(hit.id, hero.id);
});

test('samplePath interpolates a cyclic path', () => {
  const path = [{ x: 0, z: 0 }, { x: 10, z: 10 }];
  assert.deepEqual(samplePath(path, 0), { x: 0, z: 0 });
  assert.deepEqual(samplePath(path, 0.5), { x: 5, z: 5 });
  assert.deepEqual(samplePath(path, 0.75), { x: 7.5, z: 7.5 });
});

test('renderer uses architectural ink-watercolor phases', async () => {
  const source = await readFile(new URL('../public/renderer.js', import.meta.url), 'utf8');
  assert.match(source, /wash/i);
  assert.match(source, /ink/i);
  assert.match(source, /paper/i);
  assert.match(source, /drawWatercolorBloom/);
});
