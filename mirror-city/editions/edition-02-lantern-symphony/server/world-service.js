import { readFileSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const clone = (value) => structuredClone(value);

export function createPerspectiveService({ dataDir, demoUrl, profile, collect, build, validate, now = () => new Date() }) {
  const directory = typeof dataDir === 'string' ? resolve(dataDir) : fileURLToPath(dataDir);
  const cachePath = join(directory, 'latest-world.json');
  const demo = JSON.parse(readFileSync(demoUrl, 'utf8'));
  let current = demo;
  let hasCache = false;
  let lastError = null;

  async function init() {
    await mkdir(directory, { recursive: true });
    try {
      const parsed = JSON.parse(await readFile(cachePath, 'utf8'));
      if (validate(parsed).ok && parsed.profileVersion === profile.id) {
        current = parsed;
        hasCache = true;
      }
    } catch {}
  }

  async function refresh() {
    try {
      const { articles, errors } = await collect();
      const snapshot = build({ articles, errors, day: now().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }), now: now() });
      if (!validate(snapshot).ok) throw new Error('INVALID_SNAPSHOT');
      current = snapshot;
      await writeFile(`${cachePath}.tmp`, JSON.stringify({ ...snapshot, profileVersion: profile.id }, null, 2));
      await rename(`${cachePath}.tmp`, cachePath);
      hasCache = true;
      lastError = null;
    } catch (error) {
      lastError = error.message;
      if (current.status !== 'demo') current = { ...current, status: 'cached' };
    }
    return clone(current);
  }

  return {
    init,
    refresh,
    getCurrent: ({ demo: showDemo = false } = {}) => clone(showDemo ? { ...demo, status: 'demo' } : current),
    getHealth: () => ({ ok: true, hasCache, status: current.status, profileVersion: profile.id, lastError })
  };
}
