import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildPopCollage } from '../public/pop/engine.js';
import { samplePopMelt } from '../public/pop/melt.js';
const snapshot = { seed: 59019, theme: { palette: ['#f7d83d', '#e83a2c', '#2b66c8', '#35bca8', '#ef6aa4', '#1b1b1b', '#faf0da'], scene: 'living-room-spectacle', itemCount: 22, collageDensity: 0.76, irony: 0.7 }, article: { title: 'China unveils new plan for electric vehicles', summary: 'Beijing sets targets for industry and exports.' }, reasoning: { matchedTerms: ['China', 'industry'] } };
test('Pop collage is deterministic and item-shaped', () => { const a = buildPopCollage(snapshot), b = buildPopCollage(snapshot); assert.deepEqual(a, b); assert.equal(a.items.length, 22); assert.ok(a.items.some((item) => item.type === 'tv')); assert.ok(a.items.some((item) => item.type === 'car')); assert.ok(a.halftones.length > 0); });
test('Pop melt merges elements then disappears', () => { const a = samplePopMelt(42, 0.16), b = samplePopMelt(42, 0.52), c = samplePopMelt(42, 0.98); assert.ok(b.merge > a.merge); assert.ok(c.poolAlpha <= 0.05); assert.ok(c.itemAlpha <= 0.05); });
test('Pop page preserves English source and relative assets', async () => { const html = await readFile(new URL('../public/pop/index.html', import.meta.url), 'utf8'); assert.match(html, /POP LENS/); assert.match(html, /Source text · English/); assert.match(html, /href="\.\/styles\.css"/); assert.match(html, /src="\.\/main\.js"/); });
