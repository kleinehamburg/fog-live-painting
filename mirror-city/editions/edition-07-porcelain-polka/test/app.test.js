import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createEdition07Handler } from '../server/app.js';

const shellDir = await mkdtemp(join(tmpdir(), 'porcelain-shell-'));
const sharedDir = await mkdtemp(join(tmpdir(), 'porcelain-shared-'));
await writeFile(join(shellDir, 'index.html'), '<h1>PORCELAIN / POLKA</h1>');
await writeFile(join(sharedDir, 'deterministic.js'), 'export const x=1;');
const json = (value) => async (req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };

test('mounts both perspectives and shared modules', async () => {
  const server = createServer(createEdition07Handler({
    mounts: [
      { prefix: '/porcelain', handler: json({ side: 'cn-jp' }) },
      { prefix: '/polka', handler: json({ side: 'jp-cn' }) }
    ],
    shellDir,
    sharedDir,
    health: () => ({ porcelain: { status: 'live' }, polka: { status: 'cached' } })
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.deepEqual(await (await fetch(`${base}/porcelain/api/world`)).json(), { side: 'cn-jp' });
    assert.deepEqual(await (await fetch(`${base}/polka/api/world`)).json(), { side: 'jp-cn' });
    assert.equal((await fetch(`${base}/shared/deterministic.js`)).status, 200);
    assert.equal((await (await fetch(`${base}/api/health`)).json()).status, 'porcelain-polka');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
