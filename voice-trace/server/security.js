import { createHmac, timingSafeEqual } from 'node:crypto';

export function signValue(value, secret) {
  const signature = createHmac('sha256', secret).update(value).digest('base64url');
  return `${value}.${signature}`;
}

export function verifySignedValue(signed, secret) {
  if (typeof signed !== 'string') return null;
  const split = signed.lastIndexOf('.');
  if (split <= 0) return null;

  const value = signed.slice(0, split);
  const expected = signValue(value, secret);
  const actualBuffer = Buffer.from(signed);
  const expectedBuffer = Buffer.from(expected);

  if (actualBuffer.length !== expectedBuffer.length) return null;
  return timingSafeEqual(actualBuffer, expectedBuffer) ? value : null;
}

export function hashValue(value, secret) {
  return createHmac('sha256', secret).update(value).digest('hex');
}

export function requestIp(req, { trustProxy = false } = {}) {
  if (trustProxy) {
    const forwarded = req.headers?.['x-forwarded-for'];
    const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    if (typeof first === 'string' && first.trim()) return first.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || req.connection?.remoteAddress || 'unknown';
}

export function isSameOrigin(req) {
  const origin = req.headers?.origin;
  if (!origin) return true;

  try {
    const originUrl = new URL(origin);
    return originUrl.host === req.headers.host;
  } catch {
    return false;
  }
}
