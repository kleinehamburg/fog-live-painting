import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planEgyptScene } from '../public/egypt/planner.js';
import { sampleSolarGold } from '../public/egypt/solar.js';

const snapshot = {
  seed: 103041,
  theme: {
    palette: ['#1d6a7a', '#e3ae3e', '#c96a31', '#f5e8c7', '#376255', '#7b402c'],
    scene: 'dragon-sun', columnCount: 6, reliefCount: 24, sunSize: 0.82, goldLevel: 0.74
  }
};

test('egypt scene is deterministic and densely built from ancient motifs', () => {
  const a = planEgyptScene(snapshot), b = planEgyptScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.scene, 'dragon-sun');
  assert.equal(a.elements.filter((element) => element.type === 'columns').length, 6);
  assert.equal(a.elements.filter((element) => element.type === 'relief').length, 24);
  assert.ok(a.elements.some((element) => element.type === 'sun'));
  assert.ok(a.elements.some((element) => element.type === 'dragon'));
  assert.ok(a.elements.some((element) => element.type === 'pagoda-temple'));
  assert.ok(a.elements.some((element) => element.type === 'barge'));
  assert.ok(a.elements.some((element) => element.type === 'scarab'));
});

test('different Egyptian scenes use pyramids, sphinx, barge and skyline motifs', () => {
  const greatWall = planEgyptScene({ ...snapshot, seed: 103111, theme: { ...snapshot.theme, scene: 'great-wall-dunes' } });
  const pagoda = planEgyptScene({ ...snapshot, seed: 103211, theme: { ...snapshot.theme, scene: 'pyramids-pagoda' } });
  const sphinx = planEgyptScene({ ...snapshot, seed: 103311, theme: { ...snapshot.theme, scene: 'sphinx-gate' } });
  const skyline = planEgyptScene({ ...snapshot, seed: 103411, theme: { ...snapshot.theme, scene: 'temple-skyline' } });
  assert.ok(greatWall.elements.some((element) => element.type === 'great-wall'));
  assert.ok(pagoda.elements.some((element) => element.type === 'pyramids'));
  assert.ok(sphinx.elements.some((element) => element.type === 'sphinx'));
  assert.ok(skyline.elements.some((element) => element.type === 'skyline'));
});

test('sun rises, gold floods the scene, everything turns golden and fades', () => {
  const dawn = sampleSolarGold(42, 0.1);
  const gild = sampleSolarGold(42, 0.46);
  const radiant = sampleSolarGold(42, 0.8);
  const end = sampleSolarGold(42, 1);
  assert.equal(dawn.phase, 'dawn');
  assert.equal(gild.phase, 'gild');
  assert.equal(radiant.phase, 'radiant');
  assert.equal(end.phase, 'vanish');
  assert.ok(gild.sunY < dawn.sunY);
  assert.ok(gild.gold > 0.45 && radiant.gold > 0.99);
  assert.ok(end.fade > 0.99 && end.clearAmount > 0.99);
  assert.ok(end.sunY < 220);
});

test('reduced-motion solar transition still completes', () => {
  const end = sampleSolarGold(42, 1, { reducedMotion: true });
  assert.equal(end.fade, 1);
  assert.equal(end.clearAmount, 1);
  assert.equal(end.reducedMotion, true);
});

test('egypt page, renderer and solar dissolve preserve English UI and performance guards', async () => {
  const html = await readFile(new URL('../public/egypt/index.html', import.meta.url), 'utf8');
  const renderer = await readFile(new URL('../public/egypt/renderer.js', import.meta.url), 'utf8');
  const solar = await readFile(new URL('../public/egypt/solar.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/egypt/main.js', import.meta.url), 'utf8');
  assert.match(html, /SOLAR LENS/);
  assert.match(html, /Source text · Arabic \/ English/);
  assert.match(html, /Sunrise · gild the world/);
  assert.match(html, /not reproductions of a specific monument/);
  assert.match(renderer, /WeakMap/);
  assert.doesNotMatch(`${renderer}\n${solar}`, /ctx\.filter\s*=/);
  assert.match(solar, /sampleSolarGold/);
  assert.match(solar, /drawSolarGold/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
});
