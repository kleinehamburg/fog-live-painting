import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createEdition06Handler } from '../server/app.js';

const shellDir = await mkdtemp(join(tmpdir(), 'cursive-shell-'));
const sharedDir = await mkdtemp(join(tmpdir(), 'cursive-shared-'));
await writeFile(join(shellDir, 'index.html'), '<h1>CURSIVE / CARVING</h1>');
await writeFile(join(sharedDir, 'deterministic.js'), 'export const x=1;');
const json = (value) => async (req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };

test('mounts both perspectives and shared modules', async () => {
  const server = createServer(createEdition06Handler({
    mounts: [
      { prefix: '/cursive', handler: json({ side: 'cn-af' }) },
      { prefix: '/carving', handler: json({ side: 'af-cn' }) }
    ],
    shellDir,
    sharedDir,
    health: () => ({ cursive: { status: 'live' }, carving: { status: 'cached' } })
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.deepEqual(await (await fetch(`${base}/cursive/api/world`)).json(), { side: 'cn-af' });
    assert.deepEqual(await (await fetch(`${base}/carving/api/world`)).json(), { side: 'af-cn' });
    assert.equal((await fetch(`${base}/shared/deterministic.js`)).status, 200);
    const health = await (await fetch(`${base}/api/health`)).json();
    assert.equal(health.status, 'cursive-carving');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
