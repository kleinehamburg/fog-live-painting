import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePerspective } from '../public/shell/perspectives.js';
const html = await readFile(new URL('../public/shell/index.html', import.meta.url), 'utf8');
test('shell exposes both perspectives and both renderers', () => { assert.match(html, /STITCH \/ IMPRESSION/); assert.match(html, /CHINA → FRANCE/); assert.match(html, /FRANCE → CHINA/); assert.match(html, /src="\/stitch\/"/); assert.match(html, /src="\/impression\/"/); });
test('perspective normalization falls back to cn-fr', () => { assert.equal(normalizePerspective('fr-cn'), 'fr-cn'); assert.equal(normalizePerspective('cn-fr'), 'cn-fr'); assert.equal(normalizePerspective('unknown'), 'cn-fr'); });
