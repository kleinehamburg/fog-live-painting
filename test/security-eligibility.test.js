import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createStore } from '../server/sqlite-store.js';
import { createEligibility } from '../server/eligibility.js';
import { hashValue, requestIp, signValue, verifySignedValue } from '../server/security.js';

test('signed device values reject tampering', () => {
  const signed = signValue('device-a', 'secret');
  assert.equal(verifySignedValue(signed, 'secret'), 'device-a');
  assert.equal(verifySignedValue(`${signed}x`, 'secret'), null);
  assert.equal(verifySignedValue(signed, 'other'), null);
});

test('hashing the same value with different secrets differs', () => {
  assert.notEqual(hashValue('1.2.3.4', 'a'), hashValue('1.2.3.4', 'b'));
});

test('uses forwarded IP only when proxy trust is enabled', () => {
  const req = {
    headers: { 'x-forwarded-for': '203.0.113.8, 10.0.0.2' },
    socket: { remoteAddress: '10.0.0.2' }
  };
  assert.equal(requestIp(req, { trustProxy: true }), '203.0.113.8');
  assert.equal(requestIp(req, { trustProxy: false }), '10.0.0.2');
});

test('blocks a device for 24 hours and allows after expiry', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  store.addParticipant({ deviceHash: 'device', ipHash: 'ip', joinedAt: 1000, cooldownUntil: 1000 + 86400000 });
  const eligibility = createEligibility({ store });
  assert.deepEqual(eligibility.check({ deviceHash: 'device', ipHash: 'new-ip', now: 2000 }), {
    eligible: false,
    reason: 'device-cooldown',
    retryAt: 1000 + 86400000
  });
  assert.equal(eligibility.check({ deviceHash: 'device', ipHash: 'new-ip', now: 1000 + 86400000 }).eligible, true);
  store.close();
  await rm(dir, { recursive: true, force: true });
});

test('limits an IP hash to three participants in 24 hours', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  for (let index = 0; index < 3; index += 1) {
    store.addParticipant({
      deviceHash: `d${index}`,
      ipHash: 'shared',
      joinedAt: 1000 + index,
      cooldownUntil: 90000000
    });
  }
  const eligibility = createEligibility({ store });
  const result = eligibility.check({ deviceHash: 'd4', ipHash: 'shared', now: 3000 });
  assert.equal(result.eligible, false);
  assert.equal(result.reason, 'ip-limit');
  store.close();
  await rm(dir, { recursive: true, force: true });
});
