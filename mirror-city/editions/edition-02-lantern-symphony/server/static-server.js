import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; media-src 'self' blob:; frame-ancestors 'self' http://127.0.0.1:4320 https://*.onrender.com",
  'X-Content-Type-Options': 'nosniff'
};

const sendJson = (res, status, value) => {
  const body = JSON.stringify(value);
  res.writeHead(status, { ...HEADERS, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(body) });
  res.end(body);
};

export function handler({ service, publicDir }) {
  const root = resolve(typeof publicDir === 'string' ? publicDir : fileURLToPath(publicDir));
  return async function requestHandler(req, res) {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname === '/api/world') {
        if (req.method !== 'GET') return sendJson(res, 405, { code: 'METHOD' });
        return sendJson(res, 200, service.getCurrent({ demo: url.searchParams.get('demo') === '1' }));
      }
      if (url.pathname === '/api/refresh') {
        if (req.method !== 'POST') return sendJson(res, 405, { code: 'METHOD' });
        return sendJson(res, 200, await service.refresh());
      }
      if (url.pathname === '/api/health') {
        if (req.method !== 'GET') return sendJson(res, 405, { code: 'METHOD' });
        return sendJson(res, 200, service.getHealth());
      }
      if (!['GET', 'HEAD'].includes(req.method)) return sendJson(res, 405, { code: 'METHOD' });
      const relative = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
      const target = resolve(root, relative);
      if (target !== root && !target.startsWith(`${root}${sep}`)) return sendJson(res, 403, { code: 'FORBIDDEN' });
      const body = await readFile(target);
      res.writeHead(200, { ...HEADERS, 'content-type': MIME[extname(target).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (error) {
      if (!res.headersSent) sendJson(res, 404, { code: 'NOT_FOUND', message: error.message });
    }
  };
}

export async function startServer(options) {
  const server = createServer(handler(options));
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(Number(options.port || 4319), options.host || '127.0.0.1', resolveListen);
  });
  return server;
}
