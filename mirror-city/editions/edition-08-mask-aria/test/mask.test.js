import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planMaskScene } from '../public/mask/planner.js';
import { sampleMaskChange } from '../public/mask/change.js';
import { MASK_PALETTES, MASK_VARIANT_COUNT, drawSichuanMask } from '../public/mask/mask.js';

const snapshot = {
  seed: 81027,
  theme: {
    palette: ['#b51f2b', '#171214', '#e0a83a', '#f4ead5', '#1d6a6e', '#2a4e9b'],
    motif: 'colosseum-mask', maskCount: 6, ornamentCount: 24, flameIntensity: 0.72, ribbonCount: 5
  }
};

test('mask scene is deterministic and rich in stage elements', () => {
  const a = planMaskScene(snapshot), b = planMaskScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.scene, 'colosseum-mask');
  assert.equal(a.masks.length, 6);
  assert.equal(a.ribbons.length, 5);
  assert.ok(a.elements.length >= 24);
  assert.ok(a.elements.some((element) => element.type === 'colosseum'));
  assert.ok(a.elements.some((element) => element.type === 'tricolor'));
  assert.ok(a.masks.some((mask) => mask.isHero && mask.scale > 1));
});

test('different motifs produce distinct Italian scenes', () => {
  const a = planMaskScene(snapshot);
  const b = planMaskScene({ ...snapshot, seed: 81111, theme: { ...snapshot.theme, motif: 'venice-mask' } });
  assert.notEqual(a.scene, b.scene);
  assert.ok(b.elements.some((element) => element.type === 'bridge'));
  assert.ok(b.elements.some((element) => element.type === 'gondola'));
});

test('mask changes accelerate and then vanish the whole picture', () => {
  const earlyStart = sampleMaskChange(42, 0.08);
  const earlyEnd = sampleMaskChange(42, 0.24);
  const middle = sampleMaskChange(42, 0.52);
  const lateStart = sampleMaskChange(42, 0.54);
  const late = sampleMaskChange(42, 0.7);
  const end = sampleMaskChange(42, 0.98);
  assert.equal(earlyEnd.phase, 'change');
  assert.equal(middle.phase, 'change');
  assert.ok((late.cycle - lateStart.cycle) > (earlyEnd.cycle - earlyStart.cycle) * 3);
  assert.ok(late.cycle > middle.cycle);
  assert.equal(end.phase, 'vanish');
  assert.ok(end.vanish > 0.95 && end.zoom > 0.99);
});

test('mask library exposes original variants and a safe drawing API', () => {
  assert.equal(MASK_PALETTES.length, 6);
  assert.equal(MASK_VARIANT_COUNT, 6);
  assert.equal(typeof drawSichuanMask, 'function');
});

test('mask page, renderer and change effect preserve English UI and performance guards', async () => {
  const html = await readFile(new URL('../public/mask/index.html', import.meta.url), 'utf8');
  const renderer = await readFile(new URL('../public/mask/renderer.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/mask/main.js', import.meta.url), 'utf8');
  const change = await readFile(new URL('../public/mask/change.js', import.meta.url), 'utf8');
  assert.match(html, /MASK LENS/);
  assert.match(html, /Source text · Chinese/);
  assert.match(html, /Accelerating mask changes/);
  assert.match(renderer, /WeakMap/);
  assert.match(renderer, /tricolor: drawTricolor/);
  assert.doesNotMatch(`${renderer}\n${change}`, /ctx\.filter\s*=/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
  assert.match(change, /Math\.pow\(t, 1\.85\)/);
});
