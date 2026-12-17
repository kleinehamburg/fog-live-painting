import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planOperaScene } from '../public/opera/planner.js';
import { sampleCurtain, SWAP_PROGRESS } from '../public/opera/curtain.js';

const snapshot = {
  seed: 82041,
  theme: {
    palette: ['#6b101c', '#a02031', '#e3ac4e', '#f7ebd4', '#1d2b48', '#42695f'],
    scene: 'great-wall-aria', ariaSeed: 82041, tempo: 92, staveCount: 2, petalCount: 14
  }
};

test('opera scene is deterministic and built from stage and Chinese motifs', () => {
  const a = planOperaScene(snapshot), b = planOperaScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.scene, 'great-wall-aria');
  assert.equal(a.staves.length, 2);
  assert.equal(a.petals.length, 14);
  assert.ok(a.elements.some((element) => element.type === 'great-wall'));
  assert.ok(a.elements.some((element) => element.type === 'pagoda'));
  assert.ok(a.elements.some((element) => element.type === 'lantern'));
});

test('different scenes produce different Chinese settings', () => {
  const a = planOperaScene(snapshot);
  const b = planOperaScene({ ...snapshot, seed: 82111, theme: { ...snapshot.theme, scene: 'dragon-finale' } });
  assert.notEqual(a.scene, b.scene);
  assert.ok(b.elements.some((element) => element.type === 'dragon'));
  assert.ok(!a.elements.some((element) => element.type === 'dragon'));
});

test('curtain call bows, closes, holds the new scene, then reopens', () => {
  const bow = sampleCurtain(42, 0.04);
  const closing = sampleCurtain(42, 0.45);
  const hold = sampleCurtain(42, 0.68);
  const opening = sampleCurtain(42, 0.9);
  const end = sampleCurtain(42, 1);
  assert.equal(bow.phase, 'bow');
  assert.ok(bow.bow > 0.2);
  assert.equal(closing.phase, 'close');
  assert.ok(closing.cover > 0.5 && closing.cover < 0.99);
  assert.equal(hold.phase, 'hold');
  assert.ok(hold.cover > 0.98 && hold.hold > 0.9);
  assert.equal(opening.phase, 'open');
  assert.ok(opening.cover > 0 && opening.cover < 0.8);
  assert.ok(end.cover < 0.01);
  assert.ok(SWAP_PROGRESS > 0.6 && SWAP_PROGRESS < 0.78);
});

test('opera page, renderer and curtain preserve English UI and performance guards', async () => {
  const html = await readFile(new URL('../public/opera/index.html', import.meta.url), 'utf8');
  const renderer = await readFile(new URL('../public/opera/renderer.js', import.meta.url), 'utf8');
  const curtain = await readFile(new URL('../public/opera/curtain.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/opera/main.js', import.meta.url), 'utf8');
  assert.match(html, /ARIA LENS/);
  assert.match(html, /Source text · Italian/);
  assert.match(html, /Curtain call/);
  assert.match(html, /Sound: Off/);
  assert.match(renderer, /WeakMap/);
  assert.doesNotMatch(`${renderer}\n${curtain}`, /ctx\.filter\s*=/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
  assert.match(curtain, /sample\.hold/);
  assert.match(curtain, /sample\.cover/);
});
