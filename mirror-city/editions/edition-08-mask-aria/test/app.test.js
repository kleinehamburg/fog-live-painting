import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createEdition08Handler } from '../server/app.js';

const shellDir = await mkdtemp(join(tmpdir(), 'mask-aria-shell-'));
const sharedDir = await mkdtemp(join(tmpdir(), 'mask-aria-shared-'));
await writeFile(join(shellDir, 'index.html'), '<h1>MASK / ARIA</h1>');
await writeFile(join(sharedDir, 'deterministic.js'), 'export const x=1;');
const json = (value) => async (req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };

test('mounts mask and aria perspectives and shared modules', async () => {
  const server = createServer(createEdition08Handler({
    mounts: [
      { prefix: '/mask', handler: json({ side: 'cn-it' }) },
      { prefix: '/opera', handler: json({ side: 'it-cn' }) }
    ],
    shellDir,
    sharedDir,
    health: () => ({ mask: { status: 'live' }, opera: { status: 'cached' } })
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.deepEqual(await (await fetch(`${base}/mask/api/world`)).json(), { side: 'cn-it' });
    assert.deepEqual(await (await fetch(`${base}/opera/api/world`)).json(), { side: 'it-cn' });
    assert.equal((await fetch(`${base}/shared/deterministic.js`)).status, 200);
    assert.equal((await (await fetch(`${base}/api/health`)).json()).status, 'mask-aria');
    assert.equal((await fetch(`${base}/mask`, { redirect: 'manual' })).status, 308);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
