import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planGuzhengScene } from '../public/guzheng/planner.js';
import { buildMistRig, sampleMist, SWAP_PROGRESS } from '../public/guzheng/mist.js';

const snapshot = {
  seed: 102041,
  theme: {
    palette: ['#235059', '#7f9e90', '#d8c59b', '#f4ecd9', '#b46942', '#25383f'],
    scene: 'pyramids-mist', mountainCount: 7, waterfallCount: 3, rippleCount: 24, guzhengSeed: 102041, guzhengTempo: 84
  }
};

test('guzheng landscape is deterministic and joins shanshui with Egyptian motifs', () => {
  const a = planGuzhengScene(snapshot), b = planGuzhengScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.scene, 'pyramids-mist');
  assert.equal(a.ripples.length, 24);
  assert.equal(a.mistBands.length, 4);
  assert.equal(a.elements.filter((element) => element.type === 'mountain').length, 7);
  assert.equal(a.elements.filter((element) => element.type === 'waterfall').length, 3);
  assert.ok(a.elements.some((element) => element.type === 'guzheng'));
  assert.ok(a.elements.some((element) => element.type === 'river'));
  assert.ok(a.elements.some((element) => element.type === 'pyramid'));
  assert.ok(a.elements.some((element) => element.type === 'palm'));
  assert.ok(a.elements.some((element) => element.type === 'sailboat'));
});

test('different guzheng scenes carry distinct Egyptian landmarks', () => {
  const cairo = planGuzhengScene({ ...snapshot, seed: 102111, theme: { ...snapshot.theme, scene: 'cairo-waters' } });
  const temple = planGuzhengScene({ ...snapshot, seed: 102211, theme: { ...snapshot.theme, scene: 'temple-stream' } });
  assert.ok(cairo.elements.some((element) => element.type === 'minaret'));
  assert.ok(temple.elements.some((element) => element.type === 'temple'));
});

test('mist gathers, fully veils the scene, then parts for the next image', () => {
  const gather = sampleMist(42, 0.1), hold = sampleMist(42, 0.62), clear = sampleMist(42, 1);
  assert.equal(gather.phase, 'gather');
  assert.ok(gather.cover > 0 && gather.cover < 0.7);
  assert.equal(hold.phase, 'hold');
  assert.ok(hold.cover > 0.99 && hold.hold > 0.9);
  assert.equal(clear.phase, 'clear');
  assert.ok(clear.cover < 0.01 && clear.clearAmount > 0.99);
  assert.ok(SWAP_PROGRESS > 0.6 && SWAP_PROGRESS < 0.75);
});

test('mist rig is deterministic and contains layered cloud masses and ribbons', () => {
  const a = buildMistRig(42), b = buildMistRig(42);
  assert.deepEqual(a, b);
  assert.equal(a.blobs.length, 22);
  assert.equal(a.ribbons.length, 7);
  assert.ok(a.blobs.every((blob) => blob.r >= 230 && blob.x >= -120 && blob.x <= 2040));
});

test('reduced-motion mist still completes the veil and reveal', () => {
  const end = sampleMist(42, 1, { reducedMotion: true });
  assert.equal(end.cover, 0);
  assert.equal(end.clearAmount, 1);
  assert.equal(end.swirl, 0);
});

test('guzheng page, renderer and mist preserve English UI and performance guards', async () => {
  const html = await readFile(new URL('../public/guzheng/index.html', import.meta.url), 'utf8');
  const renderer = await readFile(new URL('../public/guzheng/renderer.js', import.meta.url), 'utf8');
  const mist = await readFile(new URL('../public/guzheng/mist.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/guzheng/main.js', import.meta.url), 'utf8');
  assert.match(html, /GUZHENG LENS/);
  assert.match(html, /Source text · Chinese/);
  assert.match(html, /Mist gathers, veils and re-opens/);
  assert.match(html, /Sound: Off/);
  assert.match(renderer, /WeakMap/);
  assert.doesNotMatch(`${renderer}\n${mist}`, /ctx\.filter\s*=/);
  assert.match(mist, /buildMistRig/);
  assert.match(mist, /drawMistCall/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
});
