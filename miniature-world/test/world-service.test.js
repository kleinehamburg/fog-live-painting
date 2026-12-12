import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWorldService } from '../server/world-service.js';
import { MIRROR_CITY_PROFILE } from '../shared/profile.js';

const demoV3 = JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url)));

test('writes a v2 Mirror City cache', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'mirror-city-'));
  const service = createWorldService({
    dataDir,
    collect: async () => ({
      articles: [{ title: '美国白宫公布科技政策', summary: '', url: 'https://example.com/a', sourceName: 'CCTV', sourceUrl: 'https://news.cctv.com/world/', publishedAt: null, position: 0 }],
      errors: []
    }),
    build: () => ({ ...demoV3, status: 'live' }),
    now: () => new Date('2026-12-12T01:00:00.000Z')
  });
  await service.init();
  assert.equal((await service.refresh({ force: true })).version, 3);
  const cached = JSON.parse(await readFile(join(dataDir, 'latest-world.json'), 'utf8'));
  assert.equal(cached.profileVersion, MIRROR_CITY_PROFILE.id);
  assert.equal(service.getHealth().profileVersion, MIRROR_CITY_PROFILE.id);
  await rm(dataDir, { recursive: true, force: true });
});

test('first run without U.S. articles returns demo', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'mirror-city-'));
  const service = createWorldService({
    dataDir,
    collect: async () => ({ articles: [{ title: '欧洲多国讨论新的气候合作框架', summary: '', url: 'https://example.com/eu', sourceName: 'X', sourceUrl: 'https://example.com/world/', publishedAt: null, position: 0 }], errors: [] }),
    build: () => { throw new Error('NO_US_ARTICLES'); },
    now: () => new Date('2026-12-12T01:00:00.000Z')
  });
  await service.init();
  await service.refresh({ force: true });
  assert.equal(service.getCurrent().status, 'demo');
  assert.equal(service.getHealth().lastError.code, 'NO_US_ARTICLES');
  await rm(dataDir, { recursive: true, force: true });
});

test('ignores a version-2 architectural cache', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'mirror-city-'));
  await writeFile(join(dataDir, 'latest-world.json'), JSON.stringify({ ...demoV3, version: 2 }));
  const service = createWorldService({
    dataDir,
    collect: async () => ({ articles: [], errors: [] }),
    build: () => demoV3,
    now: () => new Date('2026-12-12T01:00:00.000Z')
  });
  await service.init();
  assert.equal(service.getCurrent().version, 3);
  assert.equal(service.getCurrent().status, 'demo');
  await rm(dataDir, { recursive: true, force: true });
});

test('failed refresh converts a live v2 world to cached without losing content', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'mirror-city-'));
  await writeFile(join(dataDir, 'latest-world.json'), JSON.stringify({ ...demoV3, status: 'live', profileVersion: MIRROR_CITY_PROFILE.id }));
  const service = createWorldService({
    dataDir,
    collect: async () => ({ articles: [], errors: [] }),
    build: () => { throw new Error('NO_US_ARTICLES'); },
    now: () => new Date('2026-12-12T01:00:00.000Z')
  });
  await service.init();
  const result = await service.refresh({ force: true });
  assert.equal(result.status, 'cached');
  assert.equal(result.article.title, demoV3.article.title);
  await rm(dataDir, { recursive: true, force: true });
});
