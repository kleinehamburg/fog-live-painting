import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePerspective } from '../public/shell/perspectives.js';

const html = await readFile(new URL('../public/shell/index.html', import.meta.url), 'utf8');

test('shell exposes both Sino-Spanish views', () => {
  assert.match(html, /DOUGONG \/ GAUDÍ/);
  assert.match(html, /CHINA → SPAIN/);
  assert.match(html, /SPAIN → CHINA/);
  assert.match(html, /src="\/dougong\/"/);
  assert.match(html, /src="\/gaudi\/"/);
  assert.equal(normalizePerspective('es-cn'), 'es-cn');
  assert.equal(normalizePerspective('bad'), 'cn-es');
});
