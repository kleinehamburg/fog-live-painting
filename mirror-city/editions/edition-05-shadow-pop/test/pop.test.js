import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildPopCollage } from '../public/pop/engine.js';
import { samplePopMelt } from '../public/pop/melt.js';
const snapshot = { seed: 59019, theme: { palette: ['#f7d83d', '#e83a2c', '#2b66c8', '#35bca8', '#ef6aa4', '#1b1b1b', '#faf0da'], scene: 'living-room-spectacle', itemCount: 22, collageDensity: 0.76, irony: 0.7 }, article: { title: 'China unveils new plan for electric vehicles', summary: 'Beijing sets targets for industry and exports.' }, reasoning: { matchedTerms: ['China', 'industry'] } };
test('Pop collage is deterministic and item-shaped', () => { const a = buildPopCollage(snapshot), b = buildPopCollage(snapshot); assert.deepEqual(a, b); assert.equal(a.items.length, 22); assert.ok(a.items.some((item) => item.type === 'tv')); assert.ok(a.items.some((item) => item.type === 'car')); assert.ok(a.halftones.length > 0); });
test('Pop melt merges elements then disappears', () => { const a = samplePopMelt(42, 0.16), b = samplePopMelt(42, 0.52), c = samplePopMelt(42, 0.98); assert.ok(b.merge > a.merge); assert.ok(c.poolAlpha <= 0.05); assert.ok(c.itemAlpha <= 0.05); });
test('Pop page preserves English source and relative assets', async () => { const html = await readFile(new URL('../public/pop/index.html', import.meta.url), 'utf8'); assert.match(html, /POP LENS/); assert.match(html, /Source text · English/); assert.match(html, /href="\.\/styles\.css"/); assert.match(html, /src="\.\/main\.js"/); });


test('Pop melt descends from top to bottom and finishes by draining', () => {
  const a = samplePopMelt(42, 0.16);
  const b = samplePopMelt(42, 0.52);
  const c = samplePopMelt(42, 0.9);
  assert.equal(a.phase, 'collapse');
  assert.equal(b.phase, 'collapse');
  assert.equal(c.phase, 'drain');
  assert.ok(b.front > a.front);
  assert.ok(c.front > 1);
  assert.ok(c.fade > 0.2);
  assert.ok(c.frontY > a.frontY);
});

test('Pop rendering caches static layers, skips hidden canvases and avoids blur filters', async () => {
  const renderer = await readFile(new URL('../public/pop/renderer.js', import.meta.url), 'utf8');
  const melt = await readFile(new URL('../public/pop/melt.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/pop/main.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('../public/pop/index.html', import.meta.url), 'utf8');
  assert.match(renderer, /WeakMap/);
  assert.match(renderer, /getBackgroundLayer/);
  assert.match(renderer, /getItemLayer/);
  assert.doesNotMatch(`${renderer}\n${melt}`, /ctx\.filter\s*=/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
  assert.match(main, /captureMeltSource/);
  assert.match(html, /Top-to-bottom melt/);
});
