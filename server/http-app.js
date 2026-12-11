import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { serveStatic } from './static-server.js';
import { createSseHub } from './sse-hub.js';
import { hashValue, isSameOrigin, requestIp, signValue, verifySignedValue } from './security.js';

const COOKIE_NAME = 'voice_trace_device';
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'"
  ].join('; '),
  'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()'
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

async function readJson(req, limit) {
  const declared = Number(req.headers['content-length'] || 0);
  if (declared > limit) {
    throw Object.assign(new Error('body too large'), { status: 413 });
  }

  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) {
      throw Object.assign(new Error('body too large'), { status: 413 });
    }
    chunks.push(chunk);
  }

  if (size === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('invalid json'), { status: 400 });
  }
}

function parseCookies(header) {
  const result = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const raw = part.slice(index + 1).trim();
    try {
      result[key] = decodeURIComponent(raw);
    } catch {
      result[key] = raw;
    }
  }
  return result;
}

function validateToken(token) {
  if (typeof token !== 'string' || token.length < 1 || token.length > 256) {
    throw Object.assign(new Error('invalid token'), { status: 400 });
  }
}

function validateFeatures(features) {
  if (!Array.isArray(features) || features.length < 1 || features.length > 5) {
    throw Object.assign(new Error('features must contain 1 to 5 items'), { status: 400 });
  }

  for (const feature of features) {
    for (const key of ['level', 'pitch', 'centroid', 'flux']) {
      if (!Number.isFinite(feature?.[key])) {
        throw Object.assign(new Error(`invalid ${key}`), { status: 400 });
      }
    }
    if (typeof feature.voiced !== 'boolean') {
      throw Object.assign(new Error('invalid voiced'), { status: 400 });
    }
  }
}

function assertSameOrigin(req) {
  if (!isSameOrigin(req)) {
    throw Object.assign(new Error('cross-origin write blocked'), { status: 403 });
  }
}

function errorStatus(error) {
  if (Number.isInteger(error?.status)) return error.status;
  if (error?.code === 'NOT_ACTIVE') return 409;
  return 500;
}

export function createHttpServer({
  rootDir = process.cwd(),
  room,
  store,
  cookieSecret,
  ipHashSecret,
  trustProxy = false,
  devMode = false,
  hub = null,
  log = () => {}
} = {}) {
  if (!room || !store) throw new TypeError('room and store are required');
  if (!cookieSecret || !ipHashSecret) throw new TypeError('cookieSecret and ipHashSecret are required');

  const sse = hub || createSseHub();

  function getDeviceId(req) {
    if (devMode) {
      const header = req.headers['x-voice-trace-dev-device'];
      const query = new URL(req.url, 'http://localhost').searchParams.get('devDeviceId');
      const candidate = Array.isArray(header) ? header[0] : (header || query);
      if (typeof candidate === 'string' && /^[a-zA-Z0-9-]{8,80}$/.test(candidate)) {
        return { deviceId: candidate, isNew: true };
      }
    }

    const cookies = parseCookies(req.headers.cookie || '');
    const existing = verifySignedValue(cookies[COOKIE_NAME], cookieSecret);
    if (existing) return { deviceId: existing, isNew: false };
    return { deviceId: randomUUID(), isNew: true };
  }

  function setDeviceCookie(res, deviceId) {
    const value = encodeURIComponent(signValue(deviceId, cookieSecret));
    res.setHeader(
      'Set-Cookie',
      `${COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`
    );
  }

  const server = http.createServer(async (req, res) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);

    let pathname;
    try {
      pathname = new URL(req.url, 'http://localhost').pathname;
    } catch {
      sendJson(res, 400, { error: 'bad request' });
      return;
    }

    try {
      if (pathname === '/api/health' && req.method === 'GET') {
        let ok = false;
        try { ok = store.healthCheck(); } catch {}
        sendJson(res, ok ? 200 : 503, { ok });
        return;
      }

      if (pathname === '/api/state' && req.method === 'GET') {
        const { deviceId } = getDeviceId(req);
        sendJson(res, 200, {
          ...room.snapshot(),
          devMode,
          viewer: room.viewerState(deviceId)
        });
        return;
      }

      if (pathname === '/api/events' && req.method === 'GET') {
        const { deviceId } = getDeviceId(req);
        sse.add(req, res, {
          snapshot: {
            ...room.snapshot(),
            devMode,
            viewer: room.viewerState(deviceId)
          }
        });
        return;
      }

      if (pathname === '/api/join' && req.method === 'POST') {
        assertSameOrigin(req);
        const { deviceId, isNew } = getDeviceId(req);
        if (isNew) setDeviceCookie(res, deviceId);
        const ipHash = hashValue(requestIp(req, { trustProxy }), ipHashSecret);
        sendJson(res, 200, room.join({ deviceId, ipHash }));
        return;
      }

      if (pathname === '/api/features' && req.method === 'POST') {
        assertSameOrigin(req);
        const body = await readJson(req, 32768);
        validateToken(body.token);
        validateFeatures(body.features);
        const points = room.submitFeatures(body.token, body.features);
        sendJson(res, 200, { accepted: points.length });
        return;
      }

      if (pathname === '/api/heartbeat' && req.method === 'POST') {
        assertSameOrigin(req);
        const body = await readJson(req, 4096);
        validateToken(body.token);
        room.heartbeat(body.token);
        sendJson(res, 200, { ok: true });
        return;
      }

      if (pathname === '/api/finish' && req.method === 'POST') {
        assertSameOrigin(req);
        const body = await readJson(req, 4096);
        validateToken(body.token);
        room.finish(body.token);
        sendJson(res, 200, { ok: true });
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: 'not found' });
        return;
      }

      await serveStatic(req, res, { rootDir, publicDir: 'public', log });
    } catch (error) {
      const status = errorStatus(error);
      if (status >= 500) log(`Request failed: ${error?.message || error}`);
      if (!res.headersSent) {
        const message = status >= 500 ? 'temporarily unavailable' : error.message;
        sendJson(res, status, { error: message });
      } else {
        res.end();
      }
    }
  });

  server.once('close', () => sse.close());
  return server;
}
