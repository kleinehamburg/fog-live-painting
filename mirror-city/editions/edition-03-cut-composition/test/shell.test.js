import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePerspective } from '../public/shell/perspectives.js';

const html = await readFile(new URL('../public/shell/index.html', import.meta.url), 'utf8');

test('shell exposes both perspectives and both renderers', () => {
  assert.match(html, /CUT \/ COMPOSITION/);
  assert.match(html, /CHINA → RUSSIA/);
  assert.match(html, /RUSSIA → CHINA/);
  assert.match(html, /src="\/paper\/"/);
  assert.match(html, /src="\/composition\/"/);
});

test('perspective normalization falls back to cn-ru', () => {
  assert.equal(normalizePerspective('ru-cn'), 'ru-cn');
  assert.equal(normalizePerspective('cn-ru'), 'cn-ru');
  assert.equal(normalizePerspective('unknown'), 'cn-ru');
  assert.equal(normalizePerspective(null), 'cn-ru');
});
