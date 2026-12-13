import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8'
};

const HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'none'"
};

function sendJson(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    ...HEADERS,
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store'
  });
  res.end(body);
}

async function dispatchMounted(req, res, url, prefix, handler) {
  if (url.pathname !== prefix && !url.pathname.startsWith(`${prefix}/`)) return false;
  if (url.pathname === prefix) {
    res.writeHead(308, { Location: `${prefix}/${url.search}` });
    res.end();
    return true;
  }
  const original = req.url;
  req.url = `${url.pathname.slice(prefix.length)}${url.search}`;
  try {
    await handler(req, res);
  } finally {
    req.url = original;
  }
  return true;
}

export function createDualHandler({ inkHandler, dripHandler, shellDir, sharedDir, services }) {
  const root = resolve(typeof shellDir === 'string' ? shellDir : fileURLToPath(shellDir));
  const sharedRoot = sharedDir
    ? resolve(typeof sharedDir === 'string' ? sharedDir : fileURLToPath(sharedDir))
    : null;

  return async function handler(req, res) {
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1');

      if (url.pathname === '/api/health') {
        if (req.method !== 'GET') return sendJson(res, 405, { code: 'METHOD' });
        return sendJson(res, 200, {
          ok: true,
          status: 'dual',
          perspectives: {
            ink: services.ink.getHealth(),
            drip: services.drip.getHealth()
          }
        });
      }

      if (await dispatchMounted(req, res, url, '/ink', inkHandler)) return;
      if (await dispatchMounted(req, res, url, '/drip', dripHandler)) return;

      if (!['GET', 'HEAD'].includes(req.method)) return sendJson(res, 405, { code: 'METHOD' });

      let decoded;
      try {
        decoded = decodeURIComponent(url.pathname);
      } catch {
        return sendJson(res, 400, { code: 'BAD_PATH' });
      }
      if (decoded.includes('\0')) return sendJson(res, 400, { code: 'BAD_PATH' });

      const isShared = Boolean(sharedRoot && decoded.startsWith('/shared/'));
      const staticRoot = isShared ? sharedRoot : root;
      const relative = isShared
        ? decoded.slice('/shared/'.length)
        : decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
      const target = resolve(staticRoot, relative);
      if (target !== staticRoot && !target.startsWith(`${staticRoot}${sep}`)) {
        return sendJson(res, 403, { code: 'FORBIDDEN' });
      }

      try {
        const body = await readFile(target);
        res.writeHead(200, {
          ...HEADERS,
          'content-type': MIME[extname(target).toLowerCase()] || 'application/octet-stream',
          'cache-control': 'no-cache'
        });
        res.end(req.method === 'HEAD' ? undefined : body);
      } catch {
        sendJson(res, 404, { code: 'NOT_FOUND' });
      }
    } catch (error) {
      if (!res.headersSent) {
        sendJson(res, 502, { code: 'PERSPECTIVE_UNAVAILABLE', message: error.message });
      } else {
        res.end();
      }
    }
  };
}

export async function startDualServer({ port = 4318, host = '127.0.0.1', ...options }) {
  const server = createServer(createDualHandler(options));
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolveListen);
  });
  return { server, url: `http://${host}:${port}` };
}
