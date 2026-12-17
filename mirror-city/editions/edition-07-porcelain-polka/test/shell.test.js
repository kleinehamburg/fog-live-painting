import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePerspective } from '../public/shell/perspectives.js';

const html = await readFile(new URL('../public/shell/index.html', import.meta.url), 'utf8');

test('shell exposes both Sino-Japanese views', () => {
  assert.match(html, /PORCELAIN \/ POLKA/);
  assert.match(html, /CHINA → JAPAN/);
  assert.match(html, /JAPAN → CHINA/);
  assert.match(html, /src="\/porcelain\/"/);
  assert.match(html, /src="\/polka\/"/);
  assert.equal(normalizePerspective('jp-cn'), 'jp-cn');
  assert.equal(normalizePerspective('bad'), 'cn-jp');
});
