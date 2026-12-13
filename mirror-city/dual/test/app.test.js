import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createDualHandler } from '../server/app.js';

const shellDir = await mkdtemp(join(tmpdir(), 'dual-shell-'));
await writeFile(join(shellDir, 'index.html'), '<h1>DUAL MIRROR</h1>');
const sharedDir = await mkdtemp(join(tmpdir(), 'dual-shared-'));
await writeFile(join(sharedDir, 'deterministic.js'), 'export const shared = true;');

const jsonHandler = (payload) => async (req, res) => {
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify(payload));
};

async function withServer(run) {
  const server = createServer(createDualHandler({
    inkHandler: jsonHandler({ perspective: 'cn-us' }),
    dripHandler: jsonHandler({ perspective: 'us-cn' }),
    shellDir,
    sharedDir,
    services: {
      ink: { getHealth: () => ({ status: 'live' }) },
      drip: { getHealth: () => ({ status: 'cached' }) }
    }
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('mounts each renderer under its own prefix', async () => {
  await withServer(async (base) => {
    assert.deepEqual(await (await fetch(`${base}/ink/api/world`)).json(), { perspective: 'cn-us' });
    assert.deepEqual(await (await fetch(`${base}/drip/api/world`)).json(), { perspective: 'us-cn' });
  });
});

test('combined health reports both perspectives', async () => {
  await withServer(async (base) => {
    const body = await (await fetch(`${base}/api/health`)).json();
    assert.equal(body.perspectives.ink.status, 'live');
    assert.equal(body.perspectives.drip.status, 'cached');
  });
});

test('serves shared renderer modules at the root shared path', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/shared/deterministic.js`);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /shared = true/);
  });
});

test('a failing drip mount does not prevent the ink mount from answering', async () => {
  const server = createServer(createDualHandler({
    inkHandler: jsonHandler({ perspective: 'cn-us' }),
    dripHandler: async () => { throw new Error('DRIP_DOWN'); },
    shellDir,
    sharedDir,
    services: {
      ink: { getHealth: () => ({ status: 'live' }) },
      drip: { getHealth: () => ({ status: 'demo' }) }
    }
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/ink/api/world`)).status, 200);
    assert.equal((await fetch(`${base}/drip/api/world`)).status, 502);
    assert.equal((await fetch(`${base}/ink/api/world`)).status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
