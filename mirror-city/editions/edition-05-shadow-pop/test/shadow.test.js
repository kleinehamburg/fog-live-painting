import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planShadowScene } from '../public/shadow/planner.js';
import { sampleShadowBlackout } from '../public/shadow/blackout.js';
const snapshot = { seed: 51017, theme: { palette: ['#6e241d', '#b1412c', '#d29b4a', '#315c58', '#f0d6aa'], motif: 'parliament-clock', screen: '#f1d5a0', puppetCount: 8, jointComplexity: 0.74, screenBrightness: 0.84 }, article: { title: '英国拟全民分摊BBC收视许可费', summary: '伦敦与英国政府' }, reasoning: { matchedTerms: ['英国', '伦敦'] } };
test('shadow scene is deterministic and articulated', () => { const a = planShadowScene(snapshot), b = planShadowScene(snapshot); assert.deepEqual(a, b); assert.equal(a.puppets.length, 8); assert.ok(a.puppets.every((p) => p.joints.length >= 5)); assert.ok(a.rods.length >= 8); });
test('shadow blackout flickers then cuts to full black', () => { const a = sampleShadowBlackout(42, 0.12), b = sampleShadowBlackout(42, 0.35), cut = sampleShadowBlackout(42, 0.62), hold = sampleShadowBlackout(42, 0.86); assert.ok(a.brightness !== b.brightness); assert.ok(cut.blackout > 0.95); assert.ok(hold.blackout > 0.99); });
test('shadow page preserves Chinese source evidence', async () => { const html = await readFile(new URL('../public/shadow/index.html', import.meta.url), 'utf8'); assert.match(html, /SHADOW LENS/); assert.match(html, /Source text · Chinese/); });


test('Shadow rendering caches static screen layers and skips hidden canvases', async () => {
  const renderer = await readFile(new URL('../public/shadow/renderer.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../public/shadow/main.js', import.meta.url), 'utf8');
  assert.match(renderer, /WeakMap/);
  assert.match(renderer, /getStaticLayers/);
  assert.match(renderer, /drawImage\(layers\.background/);
  assert.match(main, /if \(!dissolving && paused\(\)\)/);
  assert.match(main, /FRAME_INTERVAL/);
});
