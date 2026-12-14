import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../server/index.js';
test('static server serves the artwork and health endpoint', async (t) => {
  const { server, url } = await startServer({ port: 0 });
  t.after(() => server.close());
  const home = await fetch(url + '/');
  assert.equal(home.status, 200);
  assert.match(await home.text(), /id="stage"/);
  const health = await fetch(url + '/health');
  assert.deepEqual(await health.json(), { ok: true, artwork: 'twelve-seats' });
});
test('static server rejects path traversal', async (t) => {
  const { server, url } = await startServer({ port: 0 });
  t.after(() => server.close());
  const response = await fetch(url + '/..%2Fpackage.json');
  assert.equal(response.status, 404);
});
