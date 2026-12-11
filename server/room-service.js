import { createHash, randomBytes } from 'node:crypto';
import { CANVAS, advanceTrace, createTraceState } from './trace-engine.js';

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

function publicSession(session) {
  if (!session) return null;
  return {
    sessionId: session.id,
    startedAt: session.startedAt,
    endsAt: session.endsAt,
    status: session.status
  };
}

export function createRoomService({
  store,
  eligibility,
  onEvent = () => {},
  now = Date.now,
  tokenFactory = () => randomBytes(24).toString('base64url'),
  activeMs = 60000,
  reconnectMs = 10000,
  cooldownMs = 86400000
}) {
  let activeToken = null;
  let traceState = null;
  const sequenceBySession = new Map();

  function ensureActive() {
    let active = store.activeSession();

    if (!active) {
      const next = store.queuedSessions()[0];
      if (!next) return null;
      const token = tokenFactory();
      const startedAt = now();
      active = store.startSession({
        sessionId: next.id,
        tokenHash: hashToken(token),
        startedAt,
        endsAt: startedAt + activeMs,
        heartbeatAt: startedAt
      });
      activeToken = token;
      sequenceBySession.set(active.id, 0);
      const last = store.lastPoint();
      traceState = createTraceState(last ? { x: last.x, y: last.y } : {});
      onEvent('room', roomState());
    } else if (activeToken && active.tokenHash !== hashToken(activeToken)) {
      activeToken = null;
    }

    if (!sequenceBySession.has(active.id)) {
      sequenceBySession.set(
        active.id,
        store.allPoints().filter((point) => point.sessionId === active.id).length
      );
    }

    if (!traceState) {
      const last = store.lastPoint();
      traceState = createTraceState(last ? { x: last.x, y: last.y } : {});
    }

    return active;
  }

  function roomState() {
    const active = store.activeSession();
    const queued = store.queuedSessions();
    return {
      active: publicSession(active),
      queueLength: queued.length,
      queue: queued.map((session, index) => ({
        sessionId: session.id,
        position: index + 1
      }))
    };
  }

  function finishActive(reason) {
    const active = store.activeSession();
    if (!active) return;

    store.finishSession(active.id, now());
    activeToken = null;
    sequenceBySession.delete(active.id);
    onEvent('session', { sessionId: active.id, status: 'finished', reason });
    onEvent('room', roomState());
    ensureActive();
  }

  function snapshot() {
    ensureActive();
    return {
      serverTime: now(),
      canvas: { width: CANVAS.width, height: CANVAS.height },
      room: roomState(),
      points: store.allPoints(),
      lastPoint: store.lastPoint()
    };
  }

  function viewerState(deviceId) {
    const deviceHash = hashToken(deviceId);
    const participant = store.latestDeviceParticipant(deviceHash, 0);
    const pending = store.latestDeviceSession(deviceHash);

    if (!pending) return { status: 'eligible' };
    if (pending.status === 'finished' && (!participant || now() >= participant.cooldownUntil)) {
      return { status: 'eligible' };
    }

    if (pending.status === 'active') {
      const active = store.activeSession();
      const token = activeToken && active?.id === pending.id ? activeToken : null;
      return {
        status: 'active',
        sessionId: pending.id,
        sessionToken: token,
        endsAt: pending.endsAt
      };
    }

    if (pending.status === 'queued') {
      const queued = store.queuedSessions();
      const position = queued.findIndex((item) => item.id === pending.id) + 1;
      return { status: 'queued', sessionId: pending.id, position: Math.max(1, position) };
    }

    return {
      status: 'cooldown',
      sessionId: pending.id,
      retryAt: participant?.cooldownUntil || now() + cooldownMs
    };
  }

  function join({ deviceId, ipHash }) {
    const existing = viewerState(deviceId);
    if (existing.status === 'active' || existing.status === 'queued') {
      return { viewer: existing };
    }

    const deviceHash = hashToken(deviceId);
    const check = eligibility.check({ deviceHash, ipHash, now: now() });
    if (!check.eligible) {
      return {
        viewer: {
          status: 'cooldown',
          reason: check.reason,
          retryAt: check.retryAt
        }
      };
    }

    const participant = store.addParticipant({
      deviceHash,
      ipHash,
      joinedAt: now(),
      cooldownUntil: now() + cooldownMs
    });
    store.createSession({ participantId: participant.id, joinedAt: now() });
    ensureActive();
    onEvent('room', roomState());
    return { viewer: viewerState(deviceId) };
  }

  function submitFeatures(token, features) {
    const active = ensureActive();
    if (!active || active.tokenHash !== hashToken(token)) {
      throw Object.assign(new Error('session is not active'), { code: 'NOT_ACTIVE' });
    }
    if (now() >= active.endsAt) {
      finishActive('timeout');
      throw Object.assign(new Error('session is not active'), { code: 'NOT_ACTIVE' });
    }

    const confirmed = [];
    let seq = sequenceBySession.get(active.id) || 0;

    for (const feature of features) {
      const result = advanceTrace(traceState, feature);
      if (!result.point) continue;
      traceState = result.state;
      const point = {
        ...result.point,
        sessionId: active.id,
        seq,
        createdAt: now()
      };
      seq += 1;
      store.appendPoint({
        sessionId: active.id,
        seq: point.seq,
        point,
        createdAt: point.createdAt
      });
      confirmed.push(point);
      onEvent('point', point);
    }

    sequenceBySession.set(active.id, seq);
    store.touchSession(active.id, now());
    return confirmed;
  }

  function heartbeat(token) {
    const active = ensureActive();
    if (!active || active.tokenHash !== hashToken(token)) {
      throw Object.assign(new Error('session is not active'), { code: 'NOT_ACTIVE' });
    }
    if (now() >= active.endsAt) {
      finishActive('timeout');
      throw Object.assign(new Error('session is not active'), { code: 'NOT_ACTIVE' });
    }
    store.touchSession(active.id, now());
  }

  function finish(token) {
    const active = ensureActive();
    if (!active || active.tokenHash !== hashToken(token)) {
      throw Object.assign(new Error('session is not active'), { code: 'NOT_ACTIVE' });
    }
    finishActive('finished');
  }

  function tick() {
    const active = store.activeSession();
    if (!active) {
      ensureActive();
      return;
    }
    const lastHeartbeat = active.heartbeatAt || active.startedAt || now();
    if (now() >= active.endsAt) finishActive('timeout');
    else if (now() - lastHeartbeat > reconnectMs) finishActive('disconnected');
  }

  ensureActive();

  return {
    snapshot,
    viewerState,
    join,
    submitFeatures,
    heartbeat,
    finish,
    tick
  };
}
