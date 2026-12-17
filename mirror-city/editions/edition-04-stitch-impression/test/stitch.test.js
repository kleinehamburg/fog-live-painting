import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planEmbroideryScene } from '../public/stitch/planner.js';
const snapshot = { seed: 48017, theme: { id: 'culture', palette: ['#f4ead8', '#7ca9a0', '#294d76', '#cc7d8e', '#b94c4a', '#c8a364'], motif: 'garden-bird-silk', stitchStyle: 'satin-and-seed', stitchDensity: 0.74, threadCount: 34, sheen: 0.58 }, article: { title: '法国通过法案加强网络防御能力', summary: '巴黎与法国政府公布新的数字安全计划。' }, reasoning: { matchedTerms: ['法国', '巴黎'] } };
test('embroidery scene is deterministic and mapped from the report', () => { const a = planEmbroideryScene(snapshot), b = planEmbroideryScene(snapshot); assert.deepEqual(a, b); assert.equal(a.motif, 'garden-bird-silk'); assert.ok(a.stitches.length >= 200); assert.ok(a.stitches.some((stitch) => stitch.type === 'seed')); assert.ok(a.threadPath.points.length >= 20); });
test('stitch page preserves Chinese evidence and relative assets', async () => { const html = await readFile(new URL('../public/stitch/index.html', import.meta.url), 'utf8'); assert.match(html, /STITCH LENS/); assert.match(html, /Source text · Chinese/); assert.match(html, /href="\.\/styles\.css"/); assert.match(html, /src="\.\/main\.js"/); });
