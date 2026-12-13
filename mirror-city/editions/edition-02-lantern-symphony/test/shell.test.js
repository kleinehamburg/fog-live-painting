import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePerspective } from '../public/shell/perspectives.js';

const html = await readFile(new URL('../public/shell/index.html', import.meta.url), 'utf8');

test('shell exposes both perspectives and both renderers', () => {
  assert.match(html, /SINO-GERMAN LENS/);
  assert.match(html, /CHINA → GERMANY/);
  assert.match(html, /GERMANY → CHINA/);
  assert.match(html, /src="\/lantern\/"/);
  assert.match(html, /src="\/score\/"/);
});

test('perspective normalization is deterministic', () => {
  assert.equal(normalizePerspective('de-cn'), 'de-cn');
  assert.equal(normalizePerspective('cn-de'), 'cn-de');
  assert.equal(normalizePerspective('unknown'), 'cn-de');
  assert.equal(normalizePerspective(null), 'cn-de');
});
