import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planPaperCutScene } from '../public/paper/planner.js';

const snapshot = {
  seed: 31017,
  theme: { id: 'energy', palette: ['#9f251d', '#c63a24', '#e0a24a', '#f3dfbd', '#512621'], motif: 'derrick-paper-cut', symmetry: 'radial', pieceCount: 36, cutDensity: 0.72, dominantScale: 0.94 },
  article: { title: '中俄能源合作项目在莫斯科举行签约仪式', summary: '俄罗斯能源产业与双边贸易' },
  reasoning: { matchedTerms: ['俄罗斯', '能源'] }
};

test('paper-cut scene is deterministic and report-shaped', () => {
  const a = planPaperCutScene(snapshot);
  const b = planPaperCutScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.motif, 'derrick-paper-cut');
  assert.ok(a.primaryForms.length >= 3);
  assert.ok(a.perforations.length >= 12);
  assert.ok(a.pieces.length >= 20);
});

test('paper-cut page keeps Chinese evidence and relative assets', async () => {
  const html = await readFile(new URL('../public/paper/index.html', import.meta.url), 'utf8');
  assert.match(html, /PAPER LENS/);
  assert.match(html, /Source text · Chinese/);
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/main\.js"/);
});
