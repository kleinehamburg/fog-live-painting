import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildSymphonicScore } from '../public/score/score-engine.js';

const snapshot = {
  seed: 24680,
  theme: { id: 'technology', instrumentFocus: ['woodwinds', 'brass', 'percussion'], tempo: 108, key: 'A', mode: 'dorian', meter: '4/4', counterpoint: 3, dynamic: 0.72 },
  article: { title: 'China und die neue Technologiepolitik', summary: 'Peking, Chiphersteller und Handel' },
  reasoning: { matchedTerms: ['China', 'Technologie'] }
};

test('score generation is deterministic and includes all four families', () => {
  const a = buildSymphonicScore(snapshot);
  const b = buildSymphonicScore(snapshot);
  assert.deepEqual(a, b);
  assert.deepEqual(Object.keys(a.families).sort(), ['brass', 'percussion', 'strings', 'woodwinds']);
  assert.ok(a.notes.length >= 24);
  assert.equal(a.tempo, 108);
});

test('the lead theme changes instrument prominence', () => {
  const score = buildSymphonicScore(snapshot);
  assert.ok(score.families.woodwinds.gain > score.families.strings.gain);
  assert.ok(score.events.length >= 4);
});

test('score page is English-first with German source evidence and sound opt-in', async () => {
  const html = await readFile(new URL('../public/score/index.html', import.meta.url), 'utf8');
  assert.match(html, /SCORE MIRROR/);
  assert.match(html, /Source text · German/);
  assert.match(html, /SOUND ON/);
  assert.match(html, /DISSOLVE &amp; REINTERPRET|DISSOLVE & REINTERPRET/);
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/main\.js"/);
});
