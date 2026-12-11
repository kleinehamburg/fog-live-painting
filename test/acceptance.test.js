import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createStore } from '../server/sqlite-store.js';
import { createEligibility } from '../server/eligibility.js';
import { createRoomService } from '../server/room-service.js';

test('two participants create one continuous persisted artwork', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const databasePath = path.join(dir, 'room.sqlite');
  let clock = 1000;
  let tokenIndex = 0;
  let store = createStore({ databasePath });

  const makeRoom = (time = () => clock) => createRoomService({
    store,
    eligibility: createEligibility({ store }),
    now: time,
    tokenFactory: () => `token-${++tokenIndex}`
  });

  let room = makeRoom();
  const first = room.join({ deviceId: 'first', ipHash: 'ip-1' });
  room.submitFeatures(first.viewer.sessionToken, [
    { level: 0.8, pitch: 0.2, centroid: 0.3, flux: 0.1, voiced: true },
    { level: 0.7, pitch: 0.4, centroid: 0.5, flux: 0.2, voiced: true }
  ]);
  const tip = store.lastPoint();
  room.join({ deviceId: 'second', ipHash: 'ip-2' });

  clock += 60000;
  room.tick();
  const second = room.viewerState('second');
  assert.equal(second.status, 'active');
  room.submitFeatures(second.sessionToken, [
    { level: 0.9, pitch: 0.7, centroid: 0.8, flux: 0.4, voiced: true }
  ]);

  const points = store.allPoints();
  assert.equal(points.length, 3);
  assert.ok(Math.abs(points[2].x - tip.x) < 20);
  assert.ok(Math.abs(points[2].y - tip.y) < 20);

  const restoredToken = second.sessionToken;
  store.close();

  store = createStore({ databasePath });
  room = makeRoom(() => clock + 1000);
  room.submitFeatures(restoredToken, [
    { level: 0.6, pitch: 0.5, centroid: 0.4, flux: 0.2, voiced: true }
  ]);
  assert.equal(room.snapshot().points.length, 4);

  store.close();
  await rm(dir, { recursive: true, force: true });
});
