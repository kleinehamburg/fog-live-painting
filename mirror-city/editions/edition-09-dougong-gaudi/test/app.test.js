import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createEdition09Handler } from '../server/app.js';

const shellDir = await mkdtemp(join(tmpdir(), 'dougong-shell-'));
const sharedDir = await mkdtemp(join(tmpdir(), 'dougong-shared-'));
await writeFile(join(shellDir, 'index.html'), '<h1>DOUGONG / GAUDÍ</h1>');
await writeFile(join(sharedDir, 'deterministic.js'), 'export const x=1;');
const json = (value) => async (req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };

test('mounts dougong and gaudi perspectives and shared modules', async () => {
  const server = createServer(createEdition09Handler({
    mounts: [
      { prefix: '/dougong', handler: json({ side: 'cn-es' }) },
      { prefix: '/gaudi', handler: json({ side: 'es-cn' }) }
    ],
    shellDir,
    sharedDir,
    health: () => ({ dougong: { status: 'live' }, gaudi: { status: 'cached' } })
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.deepEqual(await (await fetch(`${base}/dougong/api/world`)).json(), { side: 'cn-es' });
    assert.deepEqual(await (await fetch(`${base}/gaudi/api/world`)).json(), { side: 'es-cn' });
    assert.equal((await fetch(`${base}/shared/deterministic.js`)).status, 200);
    assert.equal((await (await fetch(`${base}/api/health`)).json()).status, 'dougong-gaudi');
    assert.equal((await fetch(`${base}/dougong`, { redirect: 'manual' })).status, 308);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
