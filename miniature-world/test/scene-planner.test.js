import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MERIDIAN_CITY, planWorld } from '../public/scene-planner.js';

const snapshot = JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url)));

test('plans all seven fixed districts and a hero building', () => {
  const world = planWorld(snapshot);
  assert.deepEqual(world.city.zones.map((zone) => zone.id), [
    'federal-district', 'financial-core', 'main-street', 'innovation-campus',
    'harbor-industry', 'suburban-edge', 'river-park'
  ]);
  assert.equal(MERIDIAN_CITY.id, 'meridian-composite-us');
  assert.ok(world.buildings.length >= 12);
  assert.equal(world.buildings.filter((building) => building.role === 'hero').length, 1);
  assert.ok(world.roads.length >= 5);
  assert.ok(world.actors.some((actor) => actor.kind === 'bus'));
  assert.ok(world.actors.some((actor) => actor.kind === 'taxi'));
  assert.ok(world.activities.includes('commuting'));
  assert.ok(world.buildings.filter((building) => building.role === 'foreground').length >= 4);
});

test('keeps the city deterministic and removes Tang vocabulary', () => {
  const a = planWorld(snapshot);
  const b = planWorld(snapshot);
  assert.deepEqual(a, b);
  const serialized = JSON.stringify(a);
  for (const forbidden of ['tang-', '马车', '牛车', '肩舆', '含元殿', '里坊']) {
    assert.equal(serialized.includes(forbidden), false);
  }
});

test('same news with a new seed changes layout but not article identity', () => {
  const a = planWorld(snapshot);
  const b = planWorld({ ...snapshot, seed: snapshot.seed + 1 });
  assert.equal(a.article.title, b.article.title);
  assert.notDeepEqual(a.buildings, b.buildings);
});
