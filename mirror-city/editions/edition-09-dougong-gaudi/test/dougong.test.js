import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planDougongScene } from '../public/dougong/planner.js';
import { buildDismantleRig, sampleDismantle } from '../public/dougong/dismantle.js';

const snapshot = {
  seed: 91027,
  theme: {
    palette: ['#ae2a25', '#1b343b', '#dbaa43', '#f6e9cf', '#3e7368', '#b35a35'],
    scene: 'fan-dougong', bracketCount: 7, ornamentCount: 22, span: 0.72, tierCount: 4, ribbonCount: 4
  }
};

test('dougong scene is deterministic and richly composed', () => {
  const a = planDougongScene(snapshot), b = planDougongScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.scene, 'fan-dougong');
  assert.equal(a.ribbons.length, 4);
  assert.ok(a.elements.length >= 22);
  assert.equal(a.elements.filter((element) => element.type === 'bracket').length, 7);
  assert.ok(a.elements.some((element) => element.type === 'fan'));
  assert.ok(a.elements.some((element) => element.type === 'guitar'));
  assert.ok(a.elements.some((element) => element.type === 'roof'));
  assert.ok(a.elements.some((element) => element.type === 'columns'));
});

test('different dougong scenes produce distinct Spanish motifs', () => {
  const a = planDougongScene(snapshot);
  const b = planDougongScene({ ...snapshot, seed: 91111, theme: { ...snapshot.theme, scene: 'windmill-dougong', bracketCount: 8 } });
  assert.notEqual(a.scene, b.scene);
  assert.ok(b.elements.some((element) => element.type === 'windmill'));
  assert.equal(b.elements.filter((element) => element.type === 'bracket').length, 8);
  const lower = b.elements.filter((element) => element.type === 'bracket' && element.y > 700);
  assert.equal(lower.length, 3);
  assert.equal(new Set(lower.map((element) => element.x)).size, 3);
});

test('dismantle rig tiles the complete 16:9 canvas without gaps', () => {
  const a = buildDismantleRig({ seed: 42 }), b = buildDismantleRig({ seed: 42 });
  assert.deepEqual(a, b);
  assert.equal(a.pieces.length, 19);
  const area = a.pieces.reduce((sum, piece) => sum + piece.w * piece.h, 0);
  assert.equal(area, 1920 * 1080);
  assert.equal(a.pieces[0].type, 'roof');
  assert.equal(a.pieces.at(-1).type, 'beam');
  assert.ok(a.pieces.every((piece, index) => index === 0 || piece.start > a.pieces[index - 1].start));
  assert.ok(a.pieces.every((piece) => piece.dy < -800));
});

test('dougong pieces unlock one by one, lift away and fully clear', () => {
  const intact = sampleDismantle(42, 0);
  const early = sampleDismantle(42, 0.14);
  const middle = sampleDismantle(42, 0.55);
  const end = sampleDismantle(42, 1);
  assert.equal(intact.phase, 'intact');
  assert.ok(intact.pieces.every((piece) => piece.t === 0 && piece.alpha === 1));
  assert.ok(early.pieces.slice(0, 4).every((piece) => piece.t > 0));
  assert.ok(early.pieces.filter((piece) => piece.type === 'beam').every((piece) => piece.t === 0));
  assert.equal(middle.phase, 'dismantle');
  assert.ok(middle.movingCount > 4 && middle.removedCount > 0 && middle.removedCount < 19);
  assert.equal(end.phase, 'clear');
  assert.equal(end.removedCount, 19);
  assert.ok(end.pieces.every((piece) => piece.phase === 'gone' && piece.alpha < 0.01));
});

test('reduced motion still dismantles and regenerates completely', () => {
  const end = sampleDismantle(42, 1, { reducedMotion: true });
  assert.equal(end.removedCount, 19);
  assert.equal(end.clearAmount, 1);
});

test('dougong pages preserve English UI and performance guards', async () => {
  const html = await readFile(new URL('../public/dougong/index.html', import.meta.url), 'utf8');
  const renderer = await readFile(new URL('../public/dougong/renderer.js', import.meta.url), 'utf8');
  const dismantle = await readFile(new URL('../public/dougong/dismantle.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/dougong/main.js', import.meta.url), 'utf8');
  assert.match(html, /DOUGONG LENS/);
  assert.match(html, /Source text · Chinese/);
  assert.match(html, /Dismantle bracket by bracket/);
  assert.match(renderer, /WeakMap/);
  assert.doesNotMatch(`${renderer}\n${dismantle}`, /ctx\.filter\s*=/);
  assert.match(dismantle, /buildDismantleRig/);
  assert.match(dismantle, /drawDismantle/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
});
