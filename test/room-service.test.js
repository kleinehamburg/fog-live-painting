import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createStore } from '../server/sqlite-store.js';
import { createEligibility } from '../server/eligibility.js';
import { createRoomService } from '../server/room-service.js';

function makeClock(start = 1000) {
  let value = start;
  return {
    now: () => value,
    advance: (ms) => { value += ms; },
    set: (ms) => { value = ms; }
  };
}

async function withRoom(callback) {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  try {
    await callback({ store, dir });
  } finally {
    try { store.close(); } catch {}
    await rm(dir, { recursive: true, force: true });
  }
}

test('one active brush, then queued participant starts after 60 seconds', async () => {
  await withRoom(async ({ store }) => {
    const clock = makeClock();
    let tokenIndex = 0;
    const room = createRoomService({
      store,
      eligibility: createEligibility({ store }),
      now: clock.now,
      tokenFactory: () => `token-${++tokenIndex}`
    });

    const a = room.join({ deviceId: 'a', ipHash: 'ip-a' });
    const b = room.join({ deviceId: 'b', ipHash: 'ip-b' });
    assert.equal(a.viewer.status, 'active');
    assert.equal(a.viewer.sessionToken, 'token-1');
    assert.equal(b.viewer.status, 'queued');
    assert.equal(b.viewer.position, 1);
    assert.equal(room.snapshot().room.active.sessionId, a.viewer.sessionId);

    clock.advance(60000);
    room.tick();
    const bState = room.viewerState('b');
    assert.equal(bState.status, 'active');
    assert.equal(bState.sessionToken, 'token-2');
    assert.equal(room.snapshot().room.active.sessionId, b.viewer.sessionId);
  });
});

test('two near-simultaneous joins create one active and one queued session', async () => {
  await withRoom(async ({ store }) => {
    const room = createRoomService({
      store,
      eligibility: createEligibility({ store }),
      now: () => 1000,
      tokenFactory: () => 'single-token'
    });
    const results = await Promise.all([
      Promise.resolve(room.join({ deviceId: 'first', ipHash: 'ip-a' })),
      Promise.resolve(room.join({ deviceId: 'second', ipHash: 'ip-b' }))
    ]);
    assert.deepEqual(results.map((result) => result.viewer.status).sort(), ['active', 'queued']);
  });
});

test('only the active token can append persisted points', async () => {
  await withRoom(async ({ store }) => {
    const room = createRoomService({
      store,
      eligibility: createEligibility({ store }),
      now: () => 1000,
      tokenFactory: () => 'active-token'
    });
    const joined = room.join({ deviceId: 'a', ipHash: 'ip' });
    assert.throws(
      () => room.submitFeatures('wrong', [{ level: 1, pitch: 0.5, centroid: 0.5, flux: 0.1, voiced: true }]),
      /not active/
    );
    const accepted = room.submitFeatures(joined.viewer.sessionToken, [
      { level: 0.8, pitch: 0.3, centroid: 0.5, flux: 0.1, voiced: true }
    ]);
    assert.equal(accepted.length, 1);
    assert.equal(store.allPoints().length, 1);
  });
});

test('heartbeat timeout releases the brush while silence does not', async () => {
  await withRoom(async ({ store }) => {
    const clock = makeClock();
    let tokenIndex = 0;
    const room = createRoomService({
      store,
      eligibility: createEligibility({ store }),
      now: clock.now,
      tokenFactory: () => `t${++tokenIndex}`
    });
    const a = room.join({ deviceId: 'a', ipHash: 'a' });
    room.join({ deviceId: 'b', ipHash: 'b' });
    clock.advance(9000);
    room.tick();
    assert.equal(room.viewerState('a').status, 'active');
    clock.advance(1500);
    room.tick();
    assert.equal(room.viewerState('a').status, 'cooldown');
    assert.equal(room.viewerState('b').status, 'active');
    assert.ok(a.viewer.sessionToken);
  });
});
