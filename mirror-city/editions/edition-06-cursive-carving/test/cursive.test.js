import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planCursiveScene } from '../public/cursive/planner.js';
import { sampleCrumple, buildCrumpleTriangles } from '../public/cursive/crumple.js';

const snapshot = {
  seed: 61027,
  theme: {
    palette: ['#1d1a17', '#4d463d', '#9d3b2c', '#b88a4f', '#f2e7d0'],
    motif: 'railway-bridge', glyphs: ['非洲', '通途', '合作', '远方'], strokeCount: 44, dryBrush: 0.72, sealWord: '镜城'
  }
};

test('cursive scene is deterministic and calligraphic', () => {
  const a = planCursiveScene(snapshot), b = planCursiveScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.motif, 'railway-bridge');
  assert.ok(a.strokes.length >= 30);
  assert.equal('glyphs' in a, false);
  assert.equal(a.seals.length, 2);
  assert.ok(a.seals.every((seal) => !('text' in seal)));
  assert.ok(a.dots.length >= 10);
});

test('different motifs and seeds produce different ink compositions', () => {
  const a = planCursiveScene(snapshot);
  const b = planCursiveScene({ ...snapshot, seed: 61028, theme: { ...snapshot.theme, motif: 'baobab-river' } });
  assert.notEqual(a.motif, b.motif);
  assert.notDeepEqual(a.strokes.map((s) => s.points), b.strokes.map((s) => s.points));
  assert.ok(b.strokes.some((s) => s.points.length >= 3));
});

test('news keywords alter the brushwork without becoming readable characters', () => {
  const a = planCursiveScene(snapshot);
  const b = planCursiveScene({ ...snapshot, theme: { ...snapshot.theme, glyphs: ['铁路', '港口', '贸易', '合作'] } });
  assert.notDeepEqual(a.strokes.map((stroke) => stroke.points), b.strokes.map((stroke) => stroke.points));
  assert.ok(a.seals.every((seal) => !('text' in seal)));
  assert.ok(b.seals.every((seal) => !('text' in seal)));
});

test('xuan paper crumple folds, gathers into a ball and clears', () => {
  const early = sampleCrumple(42, 0.12), middle = sampleCrumple(42, 0.52), ball = sampleCrumple(42, 0.82), end = sampleCrumple(42, 0.99);
  assert.equal(early.phase, 'crumple');
  assert.ok(middle.fold > early.fold);
  assert.equal(ball.phase, 'ball');
  assert.ok(ball.ballIn > 0.95);
  assert.equal(end.phase, 'clear');
  assert.ok(end.ballOut > 0.8 && end.fade > 0.8);
});

test('crumple triangles are deterministic and collapse toward the paper ball', () => {
  const a = buildCrumpleTriangles(42), b = buildCrumpleTriangles(42);
  assert.deepEqual(a, b);
  assert.equal(a.length, 40);
  for (const triangle of a) {
    const centroid = triangle.target.reduce((sum, p) => [sum[0] + p.x / 3, sum[1] + p.y / 3], [0, 0]);
    const distance = Math.hypot(centroid[0] - 960, centroid[1] - 540);
    assert.ok(distance < 230);
  }
});

test('cursive page keeps Chinese evidence and avoids expensive filters', async () => {
  const html = await readFile(new URL('../public/cursive/index.html', import.meta.url), 'utf8');
  const planner = await readFile(new URL('../public/cursive/planner.js', import.meta.url), 'utf8');
  const renderer = await readFile(new URL('../public/cursive/renderer.js', import.meta.url), 'utf8');
  const crumple = await readFile(new URL('../public/cursive/crumple.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/cursive/main.js', import.meta.url), 'utf8');
  assert.match(html, /CURSIVE LENS/);
  assert.match(html, /Source text · Chinese/);
  assert.match(html, /Crumple into xuan paper/);
  assert.match(renderer, /WeakMap/);
  assert.doesNotMatch(`${renderer}\n${crumple}`, /ctx\.filter\s*=/);
  assert.doesNotMatch(renderer, /fillText|STKaiti|KaiTi|Songti|Noto Serif CJK/);
  assert.doesNotMatch(planner, /glyphLayout|glyphWords/);
  assert.doesNotMatch(main, /GLYPHS/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
});
