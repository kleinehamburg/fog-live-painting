import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planPorcelainScene } from '../public/porcelain/planner.js';
import { sampleExplosion, buildPorcelainRig } from '../public/porcelain/explode.js';

const snapshot = {
  seed: 71027,
  theme: {
    palette: ['#12366e', '#275ca2', '#78a4d2', '#d5e4f0', '#f7faf5'],
    motif: 'fuji-waves', ornamentCount: 26, glaze: 0.82, porcelainDensity: 0.74
  }
};

test('porcelain scene is deterministic and richly composed', () => {
  const a = planPorcelainScene(snapshot), b = planPorcelainScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.scene, 'fuji-waves');
  assert.ok(a.elements.length >= 18);
  assert.ok(a.elements.some((element) => element.type === 'fuji'));
  assert.ok(a.elements.some((element) => element.type === 'crane'));
  assert.ok(a.waveBands >= 3);
});

test('different porcelain motifs produce different compositions', () => {
  const a = planPorcelainScene(snapshot);
  const b = planPorcelainScene({ ...snapshot, seed: 71099, theme: { ...snapshot.theme, motif: 'shinkansen-city' } });
  assert.notEqual(a.scene, b.scene);
  assert.ok(b.elements.some((element) => element.type === 'train'));
  assert.ok(b.elements.some((element) => element.type === 'skyline'));
});

test('porcelain cracks first, then bursts outward and clears', () => {
  const crack = sampleExplosion(42, 0.12), earlyBurst = sampleExplosion(42, 0.4), end = sampleExplosion(42, 0.98);
  assert.equal(crack.phase, 'crack');
  assert.ok(earlyBurst.burst > 0);
  assert.equal(end.phase, 'clear');
  assert.ok(end.burst > 0.99 && end.fade > 0.8 && end.crack > 0.99);
});

test('porcelain rig is deterministic and shatters outward from its core', () => {
  const a = buildPorcelainRig(42), b = buildPorcelainRig(42);
  assert.deepEqual(a, b);
  assert.equal(a.shards.length, 64);
  assert.equal(a.cracks.length, 17);
  assert.ok(a.blast.x > 760 && a.blast.x < 1160 && a.blast.y > 430 && a.blast.y < 650);
  for (const shard of a.shards) {
    const vx = shard.center.x - a.blast.x, vy = shard.center.y - a.blast.y;
    if (Math.hypot(vx, vy) > 120) assert.ok(vx * shard.dx + vy * shard.dy > 0);
  }
});

test('porcelain page and renderer preserve Chinese evidence and performance guards', async () => {
  const html = await readFile(new URL('../public/porcelain/index.html', import.meta.url), 'utf8');
  const renderer = await readFile(new URL('../public/porcelain/renderer.js', import.meta.url), 'utf8');
  const explode = await readFile(new URL('../public/porcelain/explode.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/porcelain/main.js', import.meta.url), 'utf8');
  assert.match(html, /PORCELAIN LENS/);
  assert.match(html, /Source text · Chinese/);
  assert.match(html, /Crack &amp; shatter porcelain/);
  assert.match(renderer, /WeakMap/);
  assert.doesNotMatch(`${renderer}\n${explode}`, /ctx\.filter\s*=/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
});
