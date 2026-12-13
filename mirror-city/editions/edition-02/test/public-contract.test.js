import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const main = await readFile(new URL('../public/main.js', import.meta.url), 'utf8');

test('drip renderer assets and APIs work when mounted under a prefix', () => {
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/main\.js\?v=7"/);
  assert.match(main, /fetch\(`\.\/\$\{path\.replace/);
  assert.doesNotMatch(main, /fetch\('\/api/);
});
