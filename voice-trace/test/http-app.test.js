import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createStore } from '../server/sqlite-store.js';
import { createEligibility } from '../server/eligibility.js';
import { createRoomService } from '../server/room-service.js';
import { createHttpServer } from '../server/http-app.js';
import { createSseHub } from '../server/sse-hub.js';

async function startApp() {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  const hub = createSseHub({ heartbeatMs: 100000 });
  const room = createRoomService({
    store,
    eligibility: createEligibility({ store }),
    now: () => 1000,
    tokenFactory: () => 'token',
    onEvent: (event, payload) => hub.broadcast(event, payload)
  });
  const server = createHttpServer({
    rootDir: path.resolve('.'),
    room,
    store,
    hub,
    cookieSecret: 'test-secret',
    ipHashSecret: 'ip-secret',
    log: () => {}
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  return {
    server,
    store,
    dir,
    base: `http://127.0.0.1:${port}`,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      store.close();
      await rm(dir, { recursive: true, force: true });
    }
  };
}

test('join sets a signed device cookie and returns active viewer state', async () => {
  const app = await startApp();
  try {
    const response = await fetch(`${app.base}/api/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: app.base },
      body: '{}'
    });
    assert.equal(response.status, 200);
    const cookie = response.headers.get('set-cookie');
    assert.match(cookie, /voice_trace_device=/);
    assert.match(cookie, /HttpOnly/);
    const body = await response.json();
    assert.equal(body.viewer.status, 'active');
    assert.equal(body.viewer.sessionToken, 'token');
  } finally {
    await app.close();
  }
});

test('features require the active token and valid feature shape', async () => {
  const app = await startApp();
  try {
    let response = await fetch(`${app.base}/api/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: app.base },
      body: '{}'
    });
    const { viewer } = await response.json();
    response = await fetch(`${app.base}/api/features`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: app.base },
      body: JSON.stringify({
        token: viewer.sessionToken,
        features: [{ level: 1.5, pitch: -1, centroid: 2, flux: 0.1, voiced: true }]
      })
    });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.accepted, 1);
  } finally {
    await app.close();
  }
});

test('SSE emits the initial snapshot and live points', async () => {
  const app = await startApp();
  const controller = new AbortController();
  try {
    let response = await fetch(`${app.base}/api/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: app.base },
      body: '{}'
    });
    const { viewer } = await response.json();
    const cookie = response.headers.get('set-cookie').split(';')[0];
    response = await fetch(`${app.base}/api/events`, {
      headers: { Cookie: cookie },
      signal: controller.signal
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/event-stream/);
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    async function readUntil(marker) {
      while (!buffer.includes(marker)) {
        const { value, done } = await reader.read();
        if (done) throw new Error(`stream ended before ${marker}`);
        buffer += decoder.decode(value, { stream: true });
      }
    }

    await readUntil('event: snapshot');
    await fetch(`${app.base}/api/features`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: app.base },
      body: JSON.stringify({
        token: viewer.sessionToken,
        features: [{ level: 0.8, pitch: 0.4, centroid: 0.5, flux: 0.1, voiced: true }]
      })
    });
    await readUntil('event: point');
    assert.match(buffer, /"sessionId":1/);
    await reader.cancel();
  } finally {
    controller.abort();
    await app.close();
  }
});

test('health reports a writable database', async () => {
  const app = await startApp();
  try {
    const response = await fetch(`${app.base}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  } finally {
    await app.close();
  }
});

test('rejects cross-origin writes and oversized feature batches', async () => {
  const app = await startApp();
  try {
    let response = await fetch(`${app.base}/api/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: '{}'
    });
    assert.equal(response.status, 403);

    response = await fetch(`${app.base}/api/features`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: app.base },
      body: JSON.stringify({
        token: 'bad',
        features: Array.from({ length: 6 }, () => ({
          level: 0.5,
          pitch: 0.5,
          centroid: 0.5,
          flux: 0.5,
          voiced: true
        }))
      })
    });
    assert.equal(response.status, 400);
  } finally {
    await app.close();
  }
});
