import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');

test('page is English-first and preserves Chinese source labeling', () => {
  assert.match(html, /Mirror City/);
  assert.match(html, /Flat ink-wash urban map/i);
  assert.match(html, /Lens: Chinese media/);
  assert.match(html, /Subject: The United States/);
  assert.match(html, /Source text · Chinese/);
  assert.match(html, /id="dissolve-button"/);
  assert.match(html, /DISSOLVE &amp; REINTERPRET|DISSOLVE & REINTERPRET/);
  assert.match(html, /Regenerate from today's reports/);
  assert.doesNotMatch(html, /一隅世界|长安|唐城/);
});

test('page exposes canvas, details, controls and module entry', () => {
  assert.match(html, /<canvas[^>]+id="world-canvas"/);
  assert.match(html, /id="status-pill"/);
  assert.match(html, /id="story-strip"/);
  assert.match(html, /id="refresh-button"/);
  assert.match(html, /id="demo-button"/);
  assert.match(html, /id="details-panel"/);
  assert.match(html, /type="module"[^>]+src="\.\/main\.js(?:\?[^\"]+)?"/);
  assert.match(html, /href="\.\/styles\.css"/);
});
