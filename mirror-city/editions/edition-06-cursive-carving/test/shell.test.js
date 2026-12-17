import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePerspective } from '../public/shell/perspectives.js';

const html = await readFile(new URL('../public/shell/index.html', import.meta.url), 'utf8');

test('shell exposes both Sino-African views', () => {
  assert.match(html, /CURSIVE \/ CARVING/);
  assert.match(html, /CHINA → AFRICA/);
  assert.match(html, /AFRICA → CHINA/);
  assert.match(html, /src="\/cursive\/"/);
  assert.match(html, /src="\/carving\/"/);
  assert.equal(normalizePerspective('af-cn'), 'af-cn');
  assert.equal(normalizePerspective('bad'), 'cn-af');
});
