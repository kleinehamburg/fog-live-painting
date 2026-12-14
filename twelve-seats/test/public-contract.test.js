import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = new URL('../public/', import.meta.url);
const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;
async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  }));
  return nested.flat();
}
test('the public directory contains no Chinese characters', async () => {
  for (const path of await files(fileURLToPath(root))) {
    if (!/\.(html|css|js|json)$/.test(path)) continue;
    assert.doesNotMatch(await readFile(path, 'utf8'), CJK, path);
  }
});
test('the HTML keeps the 16:9 stage and English document', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="stage"/);
  assert.match(html, /id="world-map"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /id="map-zoom-in"/);
  assert.match(html, /id="map-zoom-out"/);
  assert.match(html, /id="map-reset"/);
  assert.match(html, /<html lang="en">/);
});
test('the stylesheet includes reduced motion, focus, and 16:9', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /zodiac-seal-pattern/);
  assert.match(css, /zodiac-seal-medallion/);
  assert.match(css, /Chong Xi Small Seal/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /aspect-ratio:\s*16\s*\/\s*9/);
});

const exists = async (path) => {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
};

test('public China archive fragments match the unavailable state', async () => {
  const countries = JSON.parse(await readFile(new URL('../public/data/countries.json', import.meta.url), 'utf8'));
  const china = countries.find((country) => country.id === 'chn');
  const leadersPath = fileURLToPath(new URL('../public/data/leaders/china.json', import.meta.url));
  const eventsPath = fileURLToPath(new URL('../public/data/events/china.json', import.meta.url));
  const diplomatic = JSON.parse(await readFile(new URL('../public/data/diplomatic.json', import.meta.url), 'utf8'));
  const sources = JSON.parse(await readFile(new URL('../public/data/sources.json', import.meta.url), 'utf8'));
  const chinaDiplomatic = diplomatic.filter((event) => event.countryA === 'chn' || event.countryB === 'chn');
  const chinaSourceIds = new Set(['gov-cn-state-council', 'britannica-china-leaders', 'history-prc']);

  if (china.status === 'pending') {
    assert.equal(china.availability, 'unavailable');
    assert.equal(await exists(leadersPath), false);
    assert.equal(await exists(eventsPath), false);
    assert.equal(chinaDiplomatic.length, 0);
    assert.equal(sources.some((source) => chinaSourceIds.has(source.id)), false);
  } else {
    assert.equal(china.status, 'active');
    assert.equal(await exists(leadersPath), true);
    assert.equal(await exists(eventsPath), true);
    assert.ok(chinaDiplomatic.length > 0);
    assert.ok(sources.some((source) => chinaSourceIds.has(source.id)));
  }
});

test('the public app only requests archives for active countries', async () => {
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /country\.status === 'active'/);
  assert.doesNotMatch(app, /loadJson\(['"]\.\/data\/leaders\/china\.json/);
  assert.doesNotMatch(app, /loadJson\(['"]\.\/data\/events\/china\.json/);
});
