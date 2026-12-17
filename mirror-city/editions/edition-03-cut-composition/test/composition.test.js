import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildComposition } from '../public/composition/engine.js';

const snapshot = {
  seed: 77031,
  theme: { id: 'technology', palette: ['#173b8f', '#6e3f9a', '#f2c84b', '#e24a35', '#f4ead4', '#171b27'], geometryKey: 'orbital-collision', diagonal: 'rising', density: 0.7, tension: 0.82, pointCount: 24, lineCount: 12, planeCount: 8 },
  article: { title: 'Китай и Россия обсудили технологическое сотрудничество', summary: 'Пекин и Москва расширяют промышленные проекты.' },
  reasoning: { matchedTerms: ['Китай', 'технологии'] }
};

test('composition is deterministic and contains points, lines and planes', () => {
  const a = buildComposition(snapshot);
  const b = buildComposition(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.points.length, 24);
  assert.equal(a.lines.length, 12);
  assert.equal(a.planes.length, 8);
  assert.ok(a.planes.some((plane) => plane.type === 'triangle'));
});

test('composition page keeps Russian evidence and relative assets', async () => {
  const html = await readFile(new URL('../public/composition/index.html', import.meta.url), 'utf8');
  assert.match(html, /COMPOSITION LENS/);
  assert.match(html, /Source text · Russian/);
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/main\.js"/);
});
