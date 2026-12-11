import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createStore } from '../server/sqlite-store.js';

test('persists participants, sessions and points across reopen', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const databasePath = path.join(dir, 'room.sqlite');
  let store = createStore({ databasePath });
  const participant = store.addParticipant({ deviceHash: 'dev', ipHash: 'ip', joinedAt: 1000, cooldownUntil: 2000 });
  const session = store.createSession({ participantId: participant.id, joinedAt: 1000 });
  store.startSession({ sessionId: session.id, tokenHash: 'hash', startedAt: 1100, endsAt: 61100, heartbeatAt: 1100 });
  store.appendPoint({
    sessionId: session.id,
    seq: 0,
    point: { x: 900, y: 500, width: 8, hue: 210, lightness: 40, saturation: 70, alpha: 0.8 },
    createdAt: 1200
  });
  assert.equal(store.healthCheck(), true);
  store.close();

  store = createStore({ databasePath });
  assert.equal(store.latestDeviceParticipant('dev', 0).cooldownUntil, 2000);
  assert.equal(store.activeSession().tokenHash, 'hash');
  assert.deepEqual(store.lastPoint(), {
    sessionId: session.id,
    seq: 0,
    x: 900,
    y: 500,
    width: 8,
    hue: 210,
    lightness: 40,
    saturation: 70,
    alpha: 0.8
  });
  store.close();
  await rm(dir, { recursive: true, force: true });
});

test('counts IP participation inside a rolling window only', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  store.addParticipant({ deviceHash: 'a', ipHash: 'same', joinedAt: 100, cooldownUntil: 200 });
  store.addParticipant({ deviceHash: 'b', ipHash: 'same', joinedAt: 200, cooldownUntil: 300 });
  assert.equal(store.countIpJoinsSince('same', 150), 1);
  assert.equal(store.countIpJoinsSince('same', 50), 2);
  store.close();
  await rm(dir, { recursive: true, force: true });
});
