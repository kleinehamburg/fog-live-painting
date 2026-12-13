import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createLanternSymphonyHandler } from '../server/app.js';

const shellDir = await mkdtemp(join(tmpdir(), 'lantern-shell-'));
await writeFile(join(shellDir, 'index.html'), '<h1>LANTERN / SYMPHONY</h1>');
const sharedDir = await mkdtemp(join(tmpdir(), 'lantern-shared-'));
await writeFile(join(sharedDir, 'deterministic.js'), 'export const shared = true;');

const json = (value) => async (req, res) => {
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify(value));
};

test('mounted perspectives answer independently', async () => {
  const server = createServer(createLanternSymphonyHandler({
    mounts: [
      { prefix: '/lantern', handler: json({ perspective: 'cn-de' }) },
      { prefix: '/score', handler: json({ perspective: 'de-cn' }) }
    ],
    shellDir,
    sharedDir,
    health: () => ({ cnDe: { status: 'live' }, deCn: { status: 'cached' } })
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.deepEqual(await (await fetch(`${base}/lantern/api/world`)).json(), { perspective: 'cn-de' });
    assert.deepEqual(await (await fetch(`${base}/score/api/world`)).json(), { perspective: 'de-cn' });
    assert.equal((await fetch(`${base}/shared/deterministic.js`)).status, 200);
    assert.equal((await (await fetch(`${base}/api/health`)).json()).perspectives.deCn.status, 'cached');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('a failing score mount does not prevent the lantern mount from answering', async () => {
  const server = createServer(createLanternSymphonyHandler({
    mounts: [
      { prefix: '/lantern', handler: json({ perspective: 'cn-de' }) },
      { prefix: '/score', handler: async () => { throw new Error('SCORE_DOWN'); } }
    ],
    shellDir,
    sharedDir,
    health: () => ({ cnDe: { status: 'live' }, deCn: { status: 'demo' } })
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/lantern/api/world`)).status, 200);
    assert.equal((await fetch(`${base}/score/api/world`)).status, 502);
    assert.equal((await fetch(`${base}/lantern/api/world`)).status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
