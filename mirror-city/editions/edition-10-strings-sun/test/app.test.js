import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createEdition10Handler } from '../server/app.js';

const shellDir = await mkdtemp(join(tmpdir(), 'strings-shell-'));
const sharedDir = await mkdtemp(join(tmpdir(), 'strings-shared-'));
await writeFile(join(shellDir, 'index.html'), '<h1>STRINGS / SUN</h1>');
await writeFile(join(sharedDir, 'deterministic.js'), 'export const x=1;');
const json = (value) => async (req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };

test('mounts guzheng and egypt perspectives and shared modules', async () => {
  const server = createServer(createEdition10Handler({
    mounts: [
      { prefix: '/guzheng', handler: json({ side: 'cn-eg' }) },
      { prefix: '/egypt', handler: json({ side: 'eg-cn' }) }
    ],
    shellDir,
    sharedDir,
    health: () => ({ guzheng: { status: 'live' }, egypt: { status: 'cached' } })
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.deepEqual(await (await fetch(`${base}/guzheng/api/world`)).json(), { side: 'cn-eg' });
    assert.deepEqual(await (await fetch(`${base}/egypt/api/world`)).json(), { side: 'eg-cn' });
    assert.equal((await fetch(`${base}/shared/deterministic.js`)).status, 200);
    assert.equal((await (await fetch(`${base}/api/health`)).json()).status, 'strings-sun');
    assert.equal((await fetch(`${base}/guzheng`, { redirect: 'manual' })).status, 308);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
