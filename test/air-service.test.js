import test from 'node:test';
import assert from 'node:assert/strict';
import { createAirService } from '../server/air-service.js';

function snapshot() {
  return {
    source: 'TEST',
    observedAt: '2026-12-10T08:00:00',
    fetchedAt: '2026-12-10T08:01:00.000Z',
    cityCoverage: 300,
    meanAqi: 50,
    stations: Array.from({ length: 14 }, (_, index) => ({
      id: `station-${index}`,
      city: `城市${index}`,
      name: `站点${index}`,
      lat: 30 + index * 0.1,
      lon: 110 + index * 0.1,
      pm25: 20 + index,
      pm25_24h: 18 + index,
      aqi: 40 + index
    }))
  };
}

test('service keeps last live snapshot as stale on refresh failure', async () => {
  let shouldFail = false;
  let clock = 1_000;
  const source = {
    fetchSnapshot: async () => {
      if (shouldFail) throw new Error('network');
      return snapshot();
    }
  };
  const service = createAirService({
    source,
    ttlMs: 0,
    now: () => clock
  });

  const first = await service.getFogData();
  shouldFail = true;
  clock += 1;
  const second = await service.getFogData();

  assert.equal(first.mode, 'live');
  assert.equal(second.mode, 'stale');
  assert.equal(second.stationCount, 14);
  assert.match(second.warning, /最后一次成功数据/);
});

test('service returns explicit demo data when no snapshot exists', async () => {
  const service = createAirService({
    source: { fetchSnapshot: async () => { throw new Error('offline'); } },
    ttlMs: 0
  });
  const data = await service.getFogData();
  assert.equal(data.mode, 'demo');
  assert.ok(data.stations.length >= 12);
  assert.ok(Number.isFinite(data.meanPm25));
});

test('fresh cache prevents a second network request', async () => {
  let requests = 0;
  let clock = 5_000;
  const service = createAirService({
    source: {
      fetchSnapshot: async () => {
        requests += 1;
        return snapshot();
      }
    },
    ttlMs: 10_000,
    now: () => clock
  });

  await service.getFogData();
  clock += 5_000;
  await service.getFogData();
  assert.equal(requests, 1);
});
