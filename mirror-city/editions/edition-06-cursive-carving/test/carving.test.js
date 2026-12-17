import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildCarvingScene } from '../public/carving/engine.js';
import { sampleMigration } from '../public/carving/migration.js';

const snapshot = {
  seed: 62041,
  theme: {
    palette: ['#25130b', '#4b2815', '#824b24', '#c18745', '#e8c68d', '#8c3023'],
    scene: 'port-cranes', borderPattern: 'diamonds', reliefCount: 20, carvingDepth: 0.82, herdSize: 14, lightAngle: -0.7
  }
};

test('wood carving scene is deterministic and richly composed', () => {
  const a = buildCarvingScene(snapshot), b = buildCarvingScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.scene, 'port-cranes');
  assert.ok(a.elements.length >= 18);
  assert.ok(a.elements.some((element) => element.type === 'crane'));
  assert.ok(a.elements.some((element) => element.type === 'ship'));
  assert.equal(a.herd.length, 14);
});

test('different scenes build different carved reliefs and borders', () => {
  const a = buildCarvingScene(snapshot);
  const b = buildCarvingScene({ ...snapshot, seed: 62099, theme: { ...snapshot.theme, scene: 'palace-skyline', borderPattern: 'zigzags' } });
  assert.notEqual(a.scene, b.scene);
  assert.notEqual(a.borderPattern, b.borderPattern);
  assert.ok(b.elements.some((element) => element.type === 'palace'));
  assert.ok(!a.elements.some((element) => element.type === 'palace'));
});

test('migration herd contains a diverse left-to-right African animal procession', () => {
  const scene = buildCarvingScene(snapshot);
  const types = new Set(scene.herd.map((animal) => animal.type));
  for (const type of ['elephant', 'giraffe', 'zebra', 'lion', 'rhino', 'buffalo']) assert.ok(types.has(type), `missing ${type}`);
  assert.ok(scene.herd.every((animal) => animal.start < 0.3));
});

test('wildlife migration sweeps the relief out and then fades', () => {
  const early = sampleMigration(42, 0.12), middle = sampleMigration(42, 0.52), end = sampleMigration(42, 0.98);
  assert.equal(early.phase, 'migrate');
  assert.ok(middle.push > early.push);
  assert.ok(middle.herd > early.herd);
  assert.equal(end.phase, 'fade');
  assert.ok(end.push > 0.99 && end.herd > 0.99 && end.fade > 0.8);
});

test('carving page preserves English evidence and performance guards', async () => {
  const html = await readFile(new URL('../public/carving/index.html', import.meta.url), 'utf8');
  const renderer = await readFile(new URL('../public/carving/renderer.js', import.meta.url), 'utf8');
  const migration = await readFile(new URL('../public/carving/migration.js', import.meta.url), 'utf8');
  const animals = await readFile(new URL('../public/carving/animals.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/carving/main.js', import.meta.url), 'utf8');
  assert.match(html, /CARVING LENS/);
  assert.match(html, /Source text · English/);
  assert.match(html, /Wildlife migration sweep/);
  assert.match(renderer, /WeakMap/);
  assert.doesNotMatch(`${renderer}\n${migration}\n${animals}`, /ctx\.filter\s*=/);
  assert.match(migration, /const x = -330 \+ eased \* \(WIDTH \+ 700\)/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
});
