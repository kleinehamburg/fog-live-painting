import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequestHandler } from '../server/static-server.js';

const service = {
  getCurrent: ({ demo = false } = {}) => ({
    status: demo ? 'demo' : 'cached',
    article: { title: demo ? '演示世界' : '旧世界' }
  }),
  refresh: async () => ({ status: 'cached', article: { title: '旧世界' } }),
  getHealth: () => ({ ok: true, hasCache: false })
};

async function withServer(run) {
  const handler = createRequestHandler({
    worldService: service,
    publicDir: new URL('../public/', import.meta.url),
    sharedDir: new URL('../shared/', import.meta.url)
  });
  const server = createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('world and health endpoints return JSON', async () => {
  await withServer(async (base) => {
    const world = await fetch(`${base}/api/world`);
    assert.equal(world.status, 200);
    assert.match(world.headers.get('content-type'), /application\/json/);
    assert.equal((await world.json()).status, 'cached');
    assert.equal((await fetch(`${base}/api/health`)).status, 200);
  });
});

test('refresh is POST-only and demo query works', async () => {
  await withServer(async (base) => {
    assert.equal((await fetch(`${base}/api/refresh`)).status, 405);
    assert.equal((await fetch(`${base}/api/refresh`, { method: 'POST' })).status, 200);
    assert.equal((await (await fetch(`${base}/api/world?demo=1`)).json()).status, 'demo');
  });
});

test('server rejects path traversal and malformed methods', async () => {
  await withServer(async (base) => {
    const traversal = await fetch(`${base}/..%2fserver%2findex.js`);
    assert.ok([403, 404].includes(traversal.status));
    assert.equal((await fetch(`${base}/api/world`, { method: 'POST' })).status, 405);
  });
});

test('server serves the 16:9 page and shared deterministic module', async () => {
  await withServer(async (base) => {
    const page = await fetch(`${base}/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /world-canvas/);
    const module = await fetch(`${base}/shared/deterministic.js`);
    assert.equal(module.status, 200);
    assert.match(await module.text(), /hashString/);
  });
});
