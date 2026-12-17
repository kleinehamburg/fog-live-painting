import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'none'"
};
function sendJson(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, { ...HEADERS, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(body) });
  res.end(body);
}
async function mount(req, res, url, item) {
  if (url.pathname !== item.prefix && !url.pathname.startsWith(`${item.prefix}/`)) return false;
  if (url.pathname === item.prefix) {
    res.writeHead(308, { Location: `${item.prefix}/${url.search}` });
    res.end();
    return true;
  }
  const original = req.url;
  req.url = `${url.pathname.slice(item.prefix.length)}${url.search}`;
  try { await item.handler(req, res); } finally { req.url = original; }
  return true;
}
export function createEdition07Handler({ mounts, shellDir, sharedDir, health }) {
  const shellRoot = resolve(typeof shellDir === 'string' ? shellDir : fileURLToPath(shellDir));
  const sharedRoot = resolve(typeof sharedDir === 'string' ? sharedDir : fileURLToPath(sharedDir));
  return async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      if (url.pathname === '/api/health') {
        if (req.method !== 'GET') return sendJson(res, 405, { code: 'METHOD' });
        return sendJson(res, 200, { ok: true, status: 'porcelain-polka', perspectives: health() });
      }
      try {
        for (const item of mounts) if (await mount(req, res, url, item)) return;
      } catch (error) {
        if (!res.headersSent) return sendJson(res, 502, { code: 'PERSPECTIVE_UNAVAILABLE', message: error.message });
        return res.end();
      }
      if (!['GET', 'HEAD'].includes(req.method)) return sendJson(res, 405, { code: 'METHOD' });
      let decoded;
      try { decoded = decodeURIComponent(url.pathname); } catch { return sendJson(res, 400, { code: 'BAD_PATH' }); }
      if (decoded.includes('\0')) return sendJson(res, 400, { code: 'BAD_PATH' });
      const isShared = decoded.startsWith('/shared/');
      const sourceRoot = isShared ? sharedRoot : shellRoot;
      const rel = isShared ? decoded.slice(8) : decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
      const target = resolve(sourceRoot, rel);
      if (target !== sourceRoot && !target.startsWith(`${sourceRoot}${sep}`)) return sendJson(res, 403, { code: 'FORBIDDEN' });
      try {
        const body = await readFile(target);
        res.writeHead(200, { ...HEADERS, 'content-type': MIME[extname(target).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' });
        res.end(req.method === 'HEAD' ? undefined : body);
      } catch { sendJson(res, 404, { code: 'NOT_FOUND' }); }
    } catch (error) {
      if (!res.headersSent) sendJson(res, 500, { code: 'INTERNAL_ERROR', message: error.message });
      else res.end();
    }
  };
}
export async function startEdition07Server({ port = 4325, host = '127.0.0.1', ...options } = {}) {
  const server = createServer(createEdition07Handler(options));
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolveListen);
  });
  return { server, url: `http://${host}:${port}` };
}
