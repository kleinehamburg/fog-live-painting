import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { positionLenses } from '../core/lens-geometry.js';
test('ten lenses form a closed ellipse', () => {
  const lenses = positionLenses({ count: 10, rotation: 0, radiusX: 400, radiusY: 240, centerX: 500, centerY: 300 });
  assert.equal(lenses.length, 10);
  assert.ok(Math.abs(lenses[0].x - 900) < 0.001);
  assert.ok(Math.abs(lenses[5].x - 100) < 0.001);
});
test('rotation wraps lens positions', () => {
  const a = positionLenses({ count: 10, rotation: 0, radiusX: 100, radiusY: 100, centerX: 0, centerY: 0 });
  const b = positionLenses({ count: 10, rotation: 36, radiusX: 100, radiusY: 100, centerX: 0, centerY: 0 });
  assert.ok(Math.abs(b[0].x - a[1].x) < 0.001);
  assert.ok(Math.abs(b[0].y - a[1].y) < 0.001);
});

test('suite presents ten lenses in a top horizontal strip with click and arrow navigation', async () => {
  const css = await readFile(new URL('../suite/public/styles.css', import.meta.url), 'utf8');
  const js = await readFile(new URL('../suite/public/suite.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('../suite/public/index.html', import.meta.url), 'utf8');
  assert.match(css, /#lens-ring\{[^}]*display:flex/);
  assert.match(css, /#lens-ring\{[^}]*flex-direction:row/);
  assert.match(css, /#lens-ring\{[^}]*flex-wrap:nowrap/);
  assert.match(css, /\.lens\{[^}]*position:relative/);
  assert.doesNotMatch(css, /\.lens\{[^}]*position:absolute/);
  assert.match(js, /event\.key === 'ArrowRight'/);
  assert.match(js, /event\.key === 'ArrowLeft'/);
  assert.match(js, /button\.onclick = \(\) => select\(index\)/);
  assert.doesNotMatch(js, /positionLenses\(/);
  assert.ok(html.indexOf('id="lens-ring"') < html.indexOf('class="screen"'));
  assert.match(html, /USE ← → TO SWITCH LENSES · CLICK A LENS TO SELECT/);
});
