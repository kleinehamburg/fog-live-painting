import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildPolkaScene } from '../public/polka/engine.js';
import { sampleBounce, buildBounceMetadata } from '../public/polka/bounce.js';

const snapshot = {
  seed: 72041,
  theme: {
    palette: ['#f6d43a', '#e7332f', '#2259ad', '#121212', '#fff7e8', '#40b7a3'],
    scene: 'dotted-panda', dotDensity: 0.76, fieldCount: 12, dotSize: 34, waveStrength: 0.7, borderDots: 24
  }
};

test('polka scene is deterministic and built from dense dot fields', () => {
  const a = buildPolkaScene(snapshot), b = buildPolkaScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.scene, 'dotted-panda');
  assert.equal(a.fields.length, 12);
  assert.ok(a.elements.length >= 10);
  assert.ok(a.elements.some((element) => element.type === 'panda'));
  assert.ok(a.accentDots.length >= 60);
  assert.ok(a.floatingDots.length === 18);
});

test('different dotted scenes generate different compositions', () => {
  const a = buildPolkaScene(snapshot);
  const b = buildPolkaScene({ ...snapshot, seed: 72099, theme: { ...snapshot.theme, scene: 'dotted-dragon' } });
  assert.notEqual(a.scene, b.scene);
  assert.ok(b.elements.some((element) => element.type === 'dragon'));
  assert.ok(!a.elements.some((element) => element.type === 'dragon'));
});

test('polka dots cover, split, bounce and fade', () => {
  const early = sampleBounce(42, 0.04), split = sampleBounce(42, 0.11), middle = sampleBounce(42, 0.5), end = sampleBounce(42, 0.98);
  assert.equal(early.phase, 'split');
  assert.ok(split.cover > 0.95);
  assert.equal(middle.phase, 'bounce');
  assert.ok(middle.wave > 0.4);
  assert.equal(end.phase, 'clear');
  assert.ok(end.fade > 0.8);
});

test('bounce metadata splits dots toward both sides of the canvas', () => {
  const dots = buildBounceMetadata(42, snapshot.theme.palette);
  assert.equal(dots.length, 510);
  assert.ok(dots.some((dot) => dot.side === -1));
  assert.ok(dots.some((dot) => dot.side === 1));
  const centerDots = dots.filter((dot) => Math.abs(dot.x - 960) < 60);
  assert.ok(centerDots.some((dot) => dot.side === -1));
  assert.ok(centerDots.some((dot) => dot.side === 1));
  assert.ok(dots.every((dot) => dot.start >= 0.12 && dot.start < 0.33));
  assert.ok(dots.every((dot) => dot.bounceHeight > 40 && dot.cycles > 2));
});

test('polka page preserves Japanese evidence and bounce guards', async () => {
  const html = await readFile(new URL('../public/polka/index.html', import.meta.url), 'utf8');
  const renderer = await readFile(new URL('../public/polka/renderer.js', import.meta.url), 'utf8');
  const bounce = await readFile(new URL('../public/polka/bounce.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/polka/main.js', import.meta.url), 'utf8');
  assert.match(html, /POLKA LENS/);
  assert.match(html, /Source text · Japanese/);
  assert.match(html, /Bounce every dot off to both sides/);
  assert.match(renderer, /WeakMap/);
  assert.doesNotMatch(`${renderer}\n${bounce}`, /ctx\.filter\s*=/);
  assert.match(bounce, /dot\.side/);
  assert.match(bounce, /Math\.abs\(Math\.sin\(local \* dot\.cycles \* Math\.PI\)\)/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
});
