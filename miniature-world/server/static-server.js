import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self' http://127.0.0.1:4320 https://*.onrender.com",
  'Referrer-Policy': 'no-referrer'
};

const rootPath = (value) => resolve(typeof value === 'string' ? value : fileURLToPath(value));

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function methodNotAllowed(res, allow) {
  sendJson(res, 405, { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' }, { Allow: allow });
}

function safeTarget(root, relative) {
  const target = resolve(root, relative);
  if (target !== root && !target.startsWith(`${root}${sep}`)) return null;
  return target;
}

async function serveFile(req, res, target, contentType) {
  if (!contentType) {
    sendJson(res, 404, { code: 'NOT_FOUND', message: 'File not found' });
    return;
  }
  try {
    const body = await readFile(target);
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': contentType,
      'Content-Length': body.length,
      'Cache-Control': 'no-cache'
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EISDIR') {
      sendJson(res, 404, { code: 'NOT_FOUND', message: 'File not found' });
      return;
    }
    throw error;
  }
}

export function createRequestHandler({ worldService, publicDir, sharedDir }) {
  const publicRoot = rootPath(publicDir);
  const sharedRoot = rootPath(sharedDir);

  return async function handler(req, res) {
    try {
      const requestUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const { pathname } = requestUrl;

      if (pathname === '/api/world') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
        return sendJson(res, 200, worldService.getCurrent({ demo: requestUrl.searchParams.get('demo') === '1' }));
      }

      if (pathname === '/api/refresh') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
        return sendJson(res, 200, await worldService.refresh({ force: true }));
      }

      if (pathname === '/api/health') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
        return sendJson(res, 200, worldService.getHealth());
      }

      if (!['GET', 'HEAD'].includes(req.method)) return methodNotAllowed(res, 'GET, HEAD');

      let decoded;
      try {
        decoded = decodeURIComponent(pathname);
      } catch {
        return sendJson(res, 400, { code: 'BAD_PATH', message: 'Malformed path' });
      }
      if (decoded.includes('\0')) return sendJson(res, 400, { code: 'BAD_PATH', message: 'Malformed path' });

      const isShared = decoded.startsWith('/shared/');
      const root = isShared ? sharedRoot : publicRoot;
      const relative = isShared
        ? decoded.slice('/shared/'.length)
        : decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
      const target = safeTarget(root, relative || 'index.html');
      if (!target) return sendJson(res, 403, { code: 'FORBIDDEN', message: 'Path outside static root' });

      const contentType = MIME_TYPES[extname(target).toLowerCase()];
      await serveFile(req, res, target, contentType);
    } catch (error) {
      if (!res.headersSent) {
        sendJson(res, 500, { code: 'INTERNAL_ERROR', message: 'Internal server error' });
      } else {
        res.end();
      }
      console.error('[miniature-world] request failed', error.message);
    }
  };
}

export async function startServer({
  port = 4318,
  host = '127.0.0.1',
  worldService,
  publicDir = new URL('../public/', import.meta.url),
  sharedDir = new URL('../shared/', import.meta.url)
}) {
  const handler = createRequestHandler({ worldService, publicDir, sharedDir });
  const server = createServer(handler);
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolveListen);
  });
  return { server, url: `http://${host}:${port}` };
}
