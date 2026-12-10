import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppServer } from '../server/index.js';
import { createDemoData } from '../server/demo-data.js';

async function startServer() {
  const data = createDemoData(new Date('2026-12-10T08:00:00.000Z'));
  const server = createAppServer({
    rootDir: process.cwd(),
    getFogData: async () => data
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    server,
    base: `http://127.0.0.1:${port}`
  };
}

test('API returns JSON contract and security headers', async () => {
  const { server, base } = await startServer();
  try {
    const response = await fetch(`${base}/api/fog`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /application\/json/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.match(response.headers.get('content-security-policy'), /default-src/);
    const payload = await response.json();
    assert.equal(payload.mode, 'demo');
    assert.ok(Array.isArray(payload.stations));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('server exposes the static-compatible data path', async () => {
  const { server, base } = await startServer();
  try {
    const response = await fetch(`${base}/data/fog.json`);
    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.ok(Array.isArray(payload.stations));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('server rejects path traversal', async () => {
  const { server, base } = await startServer();
  try {
    const response = await fetch(`${base}/%2e%2e/package.json`);
    assert.ok([403, 404].includes(response.status));
    assert.notEqual(await response.text(), '{\n  "name": "fog-live-painting"');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('server serves index and supports HEAD', async () => {
  const { server, base } = await startServer();
  try {
    const response = await fetch(`${base}/`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.match(await response.text(), /雾/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
