import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createAirService } from './air-service.js';
import { createCnemcSource } from './cnemc-source.js';
import { createShenzhenSource } from './shenzhen-source.js';
import { serveStatic } from './static-server.js';

const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'"
  ].join('; '),
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

export function createAppServer({
  rootDir = process.cwd(),
  getFogData,
  log = () => {}
} = {}) {
  if (typeof getFogData !== 'function') {
    throw new TypeError('getFogData is required');
  }

  return http.createServer(async (req, res) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      res.setHeader(name, value);
    }

    let pathname;
    try {
      pathname = new URL(req.url, 'http://localhost').pathname;
    } catch {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }

    if (pathname === '/api/fog' || pathname === '/data/fog.json') {
      if (req.method !== 'GET') {
        res.writeHead(405, { Allow: 'GET' });
        res.end('Method Not Allowed');
        return;
      }

      try {
        const data = await getFogData();
        sendJson(res, 200, data);
      } catch (error) {
        log(`API route failed: ${error?.message || error}`);
        sendJson(res, 500, { error: 'Air data is temporarily unavailable.' });
      }
      return;
    }

    await serveStatic(req, res, { rootDir, publicDir: 'public', log });
  });
}

export function createRuntimeService({
  appKey = process.env.SZ_APP_KEY,
  log = console
} = {}) {
  const cnemc = createCnemcSource();
  const shenzhen = appKey
    ? createShenzhenSource({ appKey })
    : null;

  const source = {
    async fetchSnapshot() {
      if (!shenzhen) return cnemc.fetchSnapshot();

      const [national, city] = await Promise.allSettled([
        cnemc.fetchSnapshot(),
        shenzhen.fetchSnapshot()
      ]);

      if (national.status === 'rejected') throw national.reason;
      if (city.status === 'rejected' || city.value.stations.length === 0) {
        return national.value;
      }

      const seen = new Set(national.value.stations.map((station) => station.id));
      const extras = city.value.stations.filter((station) => !seen.has(station.id));
      return {
        ...national.value,
        source: 'CNEMC + SZ OPEN DATA',
        stations: [...national.value.stations, ...extras].slice(0, 64)
      };
    }
  };

  return createAirService({
    source,
    log: (message) => {
      if (typeof log.warn === 'function') log.warn(message);
      else if (typeof log.log === 'function') log.log(message);
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 4173);
  const host = process.env.HOST || '127.0.0.1';
  const service = createRuntimeService();
  const server = createAppServer({
    rootDir: process.cwd(),
    getFogData: service.getFogData,
    log: (message) => console.warn(message)
  });

  server.listen(port, host, () => {
    console.log(`雾 · live painting: http://${host}:${port}`);
    if (!process.env.SZ_APP_KEY) {
      console.log('SZ_APP_KEY not set; using nationwide CNEMC data only.');
    }
  });
}
