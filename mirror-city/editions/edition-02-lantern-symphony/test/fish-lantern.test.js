import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planFishLanternScene } from '../public/lantern/planner.js';

const snapshot = {
  seed: 12345,
  theme: { id: 'industry', fishCount: 7, palette: ['#9f2f24', '#d79a34', '#176a5b', '#203f58', '#f1d9a5'], motif: 'procession-fish', lanternScale: 0.9, processionDirection: 'downstream' },
  article: { title: '德国工业与贸易政策', summary: '柏林和德国制造业' },
  reasoning: { matchedTerms: ['德国', '工业'] }
};

test('fish-lantern scene is deterministic and keyword-shaped', () => {
  const a = planFishLanternScene(snapshot);
  const b = planFishLanternScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.fish.length, 7);
  assert.ok(a.fish.every((fish) => fish.scales > 0 && fish.fins > 0));
  assert.ok(a.procession.path.length >= 5);
  assert.ok(a.bridges.length >= 2);
});

test('different reports create different lantern choreography', () => {
  const a = planFishLanternScene(snapshot);
  const b = planFishLanternScene({ ...snapshot, seed: 98765 });
  assert.notDeepEqual(a.fish, b.fish);
});

test('lantern page is English-first with Chinese source evidence and relative assets', async () => {
  const html = await readFile(new URL('../public/lantern/index.html', import.meta.url), 'utf8');
  assert.match(html, /LANTERN MIRROR/);
  assert.match(html, /Source text · Chinese/);
  assert.match(html, /DISSOLVE &amp; REINTERPRET|DISSOLVE & REINTERPRET/);
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/main\.js"/);
});
