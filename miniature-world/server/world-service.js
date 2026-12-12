import { readFileSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stableDay } from '../shared/deterministic.js';
import { MIRROR_CITY_PROFILE } from '../shared/profile.js';
import { collectNews } from './news-sources.js';
import { validateSnapshot } from './snapshot.js';
import { buildWorldSnapshot } from './theme-engine.js';

const DEMO_URL = new URL('../data/demo-world.json', import.meta.url);
const REFRESH_INTERVAL_MS = 60_000;

const clone = (value) => structuredClone(value);

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

async function writeAtomic(path, value) {
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  await rename(temporary, path);
}

export function createWorldService({
  dataDir,
  collect = collectNews,
  build = buildWorldSnapshot,
  now = () => new Date(),
  timeZone = 'Asia/Shanghai',
  logger = console
} = {}) {
  if (!dataDir) throw new Error('DATA_DIR_REQUIRED');

  const directory = typeof dataDir === 'string' ? resolve(dataDir) : fileURLToPath(dataDir);
  const cachePath = join(directory, 'latest-world.json');
  const demo = JSON.parse(readFileSync(DEMO_URL, 'utf8'));

  let current = null;
  let hasCache = false;
  let lastAttemptAt = 0;
  let lastRefreshAt = null;
  let lastError = null;

  async function init() {
    await mkdir(directory, { recursive: true });
    try {
      const parsed = await readJson(cachePath);
      const result = validateSnapshot(parsed);
      if (!result.ok || parsed.profileVersion !== MIRROR_CITY_PROFILE.id) throw new Error('INCOMPATIBLE_CACHE');
      current = clone(parsed);
      hasCache = true;
      return;
    } catch (error) {
      if (error.code !== 'ENOENT') {
        lastError = { at: now().toISOString(), code: 'CACHE_READ_FAILED', message: error.message };
      }
    }
    const demoResult = validateSnapshot(demo);
    if (!demoResult.ok) throw new Error('DEMO_SNAPSHOT_INVALID');
    current = clone(demo);
  }

  function demoteToCached() {
    if (current && current.status !== 'demo') {
      current = { ...current, status: 'cached' };
    }
  }

  async function refresh({ force = false } = {}) {
    const nowDate = now();
    const nowMs = nowDate.getTime();
    if (!force && lastAttemptAt && nowMs - lastAttemptAt < REFRESH_INTERVAL_MS) {
      return { ...clone(current), throttled: true };
    }
    lastAttemptAt = nowMs;

    try {
      const { articles, errors } = await collect();
      if (!articles?.length) {
        lastError = {
          at: nowDate.toISOString(),
          code: 'NO_ARTICLES',
          message: errors?.map((error) => error.code).join(',') || 'No articles available'
        };
        demoteToCached();
        return clone(current);
      }

      const day = stableDay(nowDate, timeZone);
      const snapshot = build({ articles, day, now: nowDate, errors, status: 'live' });
      const result = validateSnapshot(snapshot);
      if (!result.ok) throw new Error(result.error);

      current = clone(snapshot);
      lastRefreshAt = nowDate.toISOString();
      lastError = null;
      try {
        await writeAtomic(cachePath, { ...snapshot, profileVersion: MIRROR_CITY_PROFILE.id });
        hasCache = true;
      } catch (error) {
        lastError = {
          at: nowDate.toISOString(),
          code: 'CACHE_WRITE_FAILED',
          message: error.message
        };
        logger.error?.('[miniature-world] cache write failed', error.message);
      }
      return clone(current);
    } catch (error) {
      lastError = {
        at: nowDate.toISOString(),
        code: error.message === 'NO_US_ARTICLES' ? 'NO_US_ARTICLES' : 'REFRESH_FAILED',
        message: error.message
      };
      demoteToCached();
      return clone(current);
    }
  }

  function getCurrent({ demo: requestDemo = false } = {}) {
    if (requestDemo) return { ...clone(demo), status: 'demo' };
    return clone(current || { ...demo, status: 'demo' });
  }

  function getHealth() {
    return {
      ok: Boolean(current),
      hasCache,
      lastRefreshAt,
      lastError,
      status: current?.status || 'demo',
      profileVersion: MIRROR_CITY_PROFILE.id
    };
  }

  return { init, getCurrent, refresh, getHealth };
}
