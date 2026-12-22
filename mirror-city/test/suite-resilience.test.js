import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { wakeEdition, DEFAULT_RETRY_DELAYS, LOCAL_RETRY_DELAYS } from '../suite/wake.js';

const remoteEdition = { number: 6, status: 'active', url: 'https://mirror-city-edition-06.onrender.com/' };

test('wakeEdition retries transient 502 responses until a sleeping service answers', async () => {
  const waits = [];
  let attempts = 0;
  const fetchImpl = async () => {
    attempts += 1;
    if (attempts < 3) return { ok: false, status: 502, arrayBuffer: async () => new ArrayBuffer(0) };
    return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(2) };
  };
  const result = await wakeEdition(remoteEdition, { fetchImpl, wait: async (ms) => waits.push(ms), delays: [0, 2500, 4000] });
  assert.equal(result.ok, true);
  assert.equal(result.status, 200);
  assert.equal(attempts, 3);
  assert.deepEqual(waits, [2500, 4000]);
  assert.equal(result.healthUrl, 'https://mirror-city-edition-06.onrender.com/api/health');
});

test('wakeEdition returns a bounded error after every retry fails', async () => {
  let attempts = 0;
  const fetchImpl = async () => {
    attempts += 1;
    if (attempts === 2) throw new Error('connection reset');
    return { ok: false, status: 503, arrayBuffer: async () => new ArrayBuffer(0) };
  };
  const result = await wakeEdition(remoteEdition, { fetchImpl, wait: async () => {}, delays: [0, 1000, 2000] });
  assert.equal(result.ok, false);
  assert.equal(attempts, 3);
  assert.equal(result.status, 503);
  assert.equal(result.error, 'HTTP_503');
});

test('wakeEdition fails fast for inactive or invalid editions', async () => {
  let called = false;
  const fetchImpl = async () => { called = true; return { ok: true, status: 200 }; };
  const inactive = await wakeEdition({ number: 11, status: 'coming-soon', url: '' }, { fetchImpl });
  assert.deepEqual(inactive, { ok: false, number: 11, code: 'NOT_ACTIVE' });
  assert.equal(called, false);
});

test('local wake probes use a short retry schedule instead of production cold-start delays', async () => {
  const waits = [];
  const fetchImpl = async () => { throw new Error('local server offline'); };
  const local = { number: 10, status: 'active', url: 'http://127.0.0.1:4328/' };
  const result = await wakeEdition(local, { fetchImpl, wait: async (ms) => waits.push(ms) });
  assert.equal(result.ok, false);
  assert.deepEqual(waits, [LOCAL_RETRY_DELAYS[1], LOCAL_RETRY_DELAYS[2]]);
  assert.ok(DEFAULT_RETRY_DELAYS.length > LOCAL_RETRY_DELAYS.length);
});

test('suite provides wake retries, loading state and stronger keep-awake coverage', async () => {
  const server = await readFile(new URL('../suite/server.js', import.meta.url), 'utf8');
  const suiteJs = await readFile(new URL('../suite/public/suite.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('../suite/public/index.html', import.meta.url), 'utf8');
  const css = await readFile(new URL('../suite/public/styles.css', import.meta.url), 'utf8');
  const workflow = await readFile(new URL('../../.github/workflows/keep-lens-city-awake.yml', import.meta.url), 'utf8');
  assert.match(server, /url\.pathname === '\/api\/wake'/);
  assert.match(server, /wakeEdition\(edition\)/);
  assert.match(server, /const wakeInFlight = new Map\(\)/);
  assert.match(suiteJs, /\/api\/wake\?number=/);
  assert.match(suiteJs, /let loadToken = 0/);
  assert.match(suiteJs, /WAKING LENS/);
  assert.match(suiteJs, /NEEDS A RETRY/);
  assert.match(suiteJs, /warmRemainingEditions/);
  assert.match(suiteJs, /Math\.min\(2, queue\.length\)/);
  assert.match(suiteJs, /setTimeout\(warmRemainingEditions, 1500\)/);
  assert.match(html, /id="lens-loading"/);
  assert.match(html, /id="lens-loading-detail"/);
  assert.match(css, /\.lens-loading\{/);
  assert.match(css, /@keyframes lens-spin/);
  assert.match(workflow, /cron: '\*\/5 \* \* \* \*'/);
  assert.match(workflow, /Warm active editions in parallel/);
  assert.match(workflow, /mirror-city-edition-10\.onrender\.com\/api\/health/);
  assert.match(workflow, /wait\n/);
});
