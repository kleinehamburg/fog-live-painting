import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePerspective } from '../public/shell/perspectives.js';

const html = await readFile(new URL('../public/shell/index.html', import.meta.url), 'utf8');

test('shell exposes both Sino-Egyptian views', () => {
  assert.match(html, /STRINGS \/ SUN/);
  assert.match(html, /CHINA → EGYPT/);
  assert.match(html, /EGYPT → CHINA/);
  assert.match(html, /src="\/guzheng\/"/);
  assert.match(html, /src="\/egypt\/"/);
  assert.equal(normalizePerspective('eg-cn'), 'eg-cn');
  assert.equal(normalizePerspective('bad'), 'cn-eg');
});
