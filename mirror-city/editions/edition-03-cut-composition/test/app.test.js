import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createEdition03Handler } from '../server/app.js';

const shellDir = await mkdtemp(join(tmpdir(), 'cut-shell-'));
await writeFile(join(shellDir, 'index.html'), '<h1>CUT / COMPOSITION</h1>');
const sharedDir = await mkdtemp(join(tmpdir(), 'cut-shared-'));
await writeFile(join(sharedDir, 'deterministic.js'), 'export const shared = true;');
const json = (value) => async (req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };

test('mounts paper and composition independently', async () => {
  const server = createServer(createEdition03Handler({ mounts: [{ prefix: '/paper', handler: json({ side: 'cn-ru' }) }, { prefix: '/composition', handler: json({ side: 'ru-cn' }) }], shellDir, sharedDir, health: () => ({ paper: { status: 'live' }, composition: { status: 'cached' } }) }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.deepEqual(await (await fetch(`${base}/paper/api/world`)).json(), { side: 'cn-ru' });
    assert.deepEqual(await (await fetch(`${base}/composition/api/world`)).json(), { side: 'ru-cn' });
    assert.equal((await fetch(`${base}/shared/deterministic.js`)).status, 200);
    assert.equal((await (await fetch(`${base}/api/health`)).json()).perspectives.composition.status, 'cached');
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test('a failing composition mount does not block paper', async () => {
  const server = createServer(createEdition03Handler({ mounts: [{ prefix: '/paper', handler: json({ side: 'cn-ru' }) }, { prefix: '/composition', handler: async () => { throw new Error('DOWN'); } }], shellDir, sharedDir, health: () => ({}) }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/paper/api/world`)).status, 200);
    assert.equal((await fetch(`${base}/composition/api/world`)).status, 502);
    assert.equal((await fetch(`${base}/paper/api/world`)).status, 200);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});
