import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePerspective } from '../public/perspective.js';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');

test('shell exposes both perspectives and both renderer surfaces', () => {
  assert.match(html, /LENS CITY/);
  assert.match(html, /CHINA → UNITED STATES/);
  assert.match(html, /UNITED STATES → CHINA/);
  assert.match(html, /src="\/ink\/"/);
  assert.match(html, /src="\/drip\/"/);
  assert.ok((html.match(/data-perspective=/g) || []).length >= 4);
});

test('perspective query values are normalized', () => {
  assert.equal(normalizePerspective('us-cn'), 'us-cn');
  assert.equal(normalizePerspective('cn-us'), 'cn-us');
  assert.equal(normalizePerspective('unknown'), 'cn-us');
  assert.equal(normalizePerspective(null), 'cn-us');
});
