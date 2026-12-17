import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planGaudiScene } from '../public/gaudi/planner.js';
import { buildWobbleField, sampleGaudiWobble } from '../public/gaudi/wobble.js';

const snapshot = {
  seed: 92041,
  theme: {
    palette: ['#196b89', '#e4a53a', '#cb572d', '#f5e8cf', '#3f8d75', '#7c4a9d'],
    scene: 'dragon-mosaic', towerCount: 4, mosaicDensity: 0.72, archCount: 5, shardCount: 24
  }
};

test('gaudi scene is deterministic and densely mosaicked', () => {
  const a = planGaudiScene(snapshot), b = planGaudiScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.scene, 'dragon-mosaic');
  assert.equal(a.bands.length, 3);
  assert.equal(a.shards.length, 24);
  assert.ok(a.elements.some((element) => element.type === 'dragon'));
  assert.ok(a.elements.some((element) => element.type === 'tree'));
  assert.ok(a.elements.some((element) => element.type === 'sun'));
  assert.ok(a.elements.some((element) => element.type === 'cloud'));
});

test('different gaudi scenes produce distinct Chinese motifs', () => {
  const a = planGaudiScene(snapshot);
  const b = planGaudiScene({ ...snapshot, seed: 92111, theme: { ...snapshot.theme, scene: 'great-wall-gaudi' } });
  const c = planGaudiScene({ ...snapshot, seed: 92211, theme: { ...snapshot.theme, scene: 'panda-park' } });
  assert.notEqual(a.scene, b.scene);
  assert.ok(b.elements.some((element) => element.type === 'great-wall'));
  assert.ok(c.elements.some((element) => element.type === 'panda'));
});

test('gaudi wobble passes through sway, twist, unravel and clear', () => {
  const sway = sampleGaudiWobble(42, 0.12);
  const twist = sampleGaudiWobble(42, 0.46);
  const unravel = sampleGaudiWobble(42, 0.76);
  const end = sampleGaudiWobble(42, 1);
  assert.equal(sway.phase, 'sway');
  assert.equal(twist.phase, 'twist');
  assert.equal(unravel.phase, 'unravel');
  assert.equal(end.phase, 'clear');
  assert.ok(sway.bend > 0 && twist.twist > 0.5);
  assert.ok(unravel.unravel > 0.4 && end.fade > 0.99 && end.clearAmount > 0.99);
  const reduced = sampleGaudiWobble(42, 1, { reducedMotion: true });
  assert.equal(reduced.bend, 0);
  assert.equal(reduced.twist, 0);
  assert.equal(reduced.fade, 1);
});

test('wobble field tiles the complete canvas and creates deterministic shards', () => {
  const a = buildWobbleField({ seed: 42, palette: snapshot.theme.palette, shardCount: 24 });
  const b = buildWobbleField({ seed: 42, palette: snapshot.theme.palette, shardCount: 24 });
  assert.deepEqual(a, b);
  assert.equal(a.cells.length, 32 * 12);
  const area = a.cells.reduce((sum, cell) => sum + cell.w * cell.h, 0);
  assert.equal(Math.round(area), 1920 * 1080);
  assert.ok(a.shards.length >= 36 && a.shards.length <= 64);
  assert.ok(a.cells.every((cell) => cell.delay >= 0 && cell.delay <= 0.36));
});

test('gaudi pages preserve English UI and performance guards', async () => {
  const html = await readFile(new URL('../public/gaudi/index.html', import.meta.url), 'utf8');
  const renderer = await readFile(new URL('../public/gaudi/renderer.js', import.meta.url), 'utf8');
  const wobble = await readFile(new URL('../public/gaudi/wobble.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/gaudi/main.js', import.meta.url), 'utf8');
  assert.match(html, /GAUDÍ LENS/);
  assert.match(html, /Source text · Spanish/);
  assert.match(html, /Twist, loosen and dissolve/);
  assert.match(renderer, /WeakMap/);
  assert.match(renderer, /paintMosaic/);
  assert.doesNotMatch(`${renderer}\n${wobble}`, /ctx\.filter\s*=/);
  assert.match(wobble, /buildWobbleField/);
  assert.match(wobble, /drawGaudiDissolve/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
});
