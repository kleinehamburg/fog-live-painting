import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePerspective } from '../public/shell/perspectives.js';

const html = await readFile(new URL('../public/shell/index.html', import.meta.url), 'utf8');

test('shell exposes both Sino-Italian views', () => {
  assert.match(html, /MASK \/ ARIA/);
  assert.match(html, /CHINA → ITALY/);
  assert.match(html, /ITALY → CHINA/);
  assert.match(html, /src="\/mask\/"/);
  assert.match(html, /src="\/opera\/"/);
  assert.equal(normalizePerspective('it-cn'), 'it-cn');
  assert.equal(normalizePerspective('bad'), 'cn-it');
});
