import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildImpression } from '../public/impression/engine.js';
const snapshot = { seed: 75019, theme: { id: 'culture', palette: ['#f3d7a3', '#e8a56a', '#7395a8', '#67836e', '#bd6a7b', '#f4ebd7', '#334a57'], sceneKey: 'garden-dusk', light: 'dusk', strokeCount: 520, strokeLength: 28, blurSoftness: 0.62, reflection: 0.74 }, article: { title: 'La Chine accélère sa transition énergétique', summary: 'Pékin annonce de nouveaux objectifs industriels.' }, reasoning: { matchedTerms: ['Chine', 'énergie'] } };
test('Impressionist plan is deterministic and brush-led', () => { const a = buildImpression(snapshot), b = buildImpression(snapshot); assert.deepEqual(a, b); assert.equal(a.sceneKey, 'garden-dusk'); assert.equal(a.strokes.length, 520); assert.ok(a.strokes.every((stroke) => stroke.length > 0 && stroke.width > 0)); assert.ok(a.skyBands.length >= 4); assert.ok(a.reflections.length > 0); });
test('Impression page keeps French evidence and relative assets', async () => { const html = await readFile(new URL('../public/impression/index.html', import.meta.url), 'utf8'); assert.match(html, /IMPRESSION LENS/); assert.match(html, /Source text · French/); assert.match(html, /href="\.\/styles\.css"/); assert.match(html, /src="\.\/main\.js"/); });
