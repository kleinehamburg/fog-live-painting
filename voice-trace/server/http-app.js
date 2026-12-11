import http from 'node:http';
import { serveStatic } from './static-server.js';

export function createHttpServer({ rootDir = process.cwd(), log = () => {} } = {}) {
  return http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');

    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/api/health') {
      const body = JSON.stringify({ ok: true });
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        'Cache-Control': 'no-store'
      });
      res.end(body);
      return;
    }

    await serveStatic(req, res, { rootDir, publicDir: 'public', log });
  });
}
