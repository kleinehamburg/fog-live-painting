import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EDITIONS } from '../core/edition-registry.js';
const root = fileURLToPath(new URL('./public/', import.meta.url));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const publicEditions = EDITIONS.map((edition) => ({
  ...edition,
  url: edition.number === 1
    ? process.env.EDITION_01_URL || 'http://127.0.0.1:4318/'
    : edition.number === 2
      ? process.env.EDITION_02_URL || 'http://127.0.0.1:4319/'
      : edition.number === 3
        ? process.env.EDITION_03_URL || 'http://127.0.0.1:4321/'
        : edition.number === 4
          ? process.env.EDITION_04_URL || 'http://127.0.0.1:4322/'
          : edition.number === 5
            ? process.env.EDITION_05_URL || 'http://127.0.0.1:4323/'
            : edition.number === 6
              ? process.env.EDITION_06_URL || 'http://127.0.0.1:4324/'
              : edition.number === 7
                ? process.env.EDITION_07_URL || 'http://127.0.0.1:4325/'
                : edition.number === 8
                  ? process.env.EDITION_08_URL || 'http://127.0.0.1:4326/'
                  : edition.number === 9
                    ? process.env.EDITION_09_URL || 'http://127.0.0.1:4327/'
                    : edition.number === 10
                      ? process.env.EDITION_10_URL || 'http://127.0.0.1:4328/'
                      : null
}));
const frameSources = [...new Set(publicEditions.filter((edition) => edition.url).map((edition) => new URL(edition.url).origin))].join(' ');
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    const headers = {
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': `default-src 'self'; script-src 'self'; style-src 'self'; frame-src ${frameSources}; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'`
    };
    if (url.pathname === '/api/editions') {
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(publicEditions));
      return;
    }
    const rel = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
    const body = await readFile(root + rel);
    res.writeHead(200, { ...headers, 'content-type': MIME[extname(rel)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});
const port = Number(process.env.PORT || 4320);
server.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`Lens City suite running on port ${port}`));
