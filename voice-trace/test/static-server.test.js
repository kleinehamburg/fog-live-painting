import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { resolveStaticPath } from '../server/static-server.js';

test('resolves index.html for the root route', () => {
  const result = resolveStaticPath('/tmp/app', 'public', '/');
  assert.equal(result, path.join('/tmp/app', 'public', 'index.html'));
});

test('resolves a normal nested asset', () => {
  const result = resolveStaticPath('/tmp/app', 'public', '/styles.css');
  assert.equal(result, path.join('/tmp/app', 'public', 'styles.css'));
});

test('rejects traversal and malformed paths', () => {
  assert.equal(resolveStaticPath('/tmp/app', 'public', '/../secret'), null);
  assert.equal(resolveStaticPath('/tmp/app', 'public', '/%2e%2e/secret'), null);
  assert.equal(resolveStaticPath('/tmp/app', 'public', '/%00bad'), null);
});
