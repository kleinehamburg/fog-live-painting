import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA busy_timeout = 5000;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS participants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  joined_at INTEGER NOT NULL,
  cooldown_until INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  participant_id INTEGER NOT NULL REFERENCES participants(id),
  token_hash TEXT,
  status TEXT NOT NULL CHECK(status IN ('queued','active','finished')),
  joined_at INTEGER NOT NULL,
  started_at INTEGER,
  ends_at INTEGER,
  heartbeat_at INTEGER,
  finished_at INTEGER
);

CREATE TABLE IF NOT EXISTS points (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL REFERENCES sessions(id),
  seq INTEGER NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL,
  width REAL NOT NULL,
  hue REAL NOT NULL,
  lightness REAL NOT NULL,
  saturation REAL NOT NULL,
  alpha REAL NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(session_id, seq)
);

CREATE INDEX IF NOT EXISTS idx_participants_device ON participants(device_hash, joined_at);
CREATE INDEX IF NOT EXISTS idx_participants_ip ON participants(ip_hash, joined_at);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status, joined_at);
CREATE INDEX IF NOT EXISTS idx_sessions_participant ON sessions(participant_id, joined_at);
CREATE INDEX IF NOT EXISTS idx_points_session ON points(session_id, seq);
`;

function participantFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    deviceHash: row.device_hash,
    ipHash: row.ip_hash,
    joinedAt: row.joined_at,
    cooldownUntil: row.cooldown_until
  };
}

function sessionFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    participantId: row.participant_id,
    tokenHash: row.token_hash,
    status: row.status,
    joinedAt: row.joined_at,
    startedAt: row.started_at,
    endsAt: row.ends_at,
    heartbeatAt: row.heartbeat_at,
    finishedAt: row.finished_at
  };
}

function pointFromRow(row) {
  if (!row) return null;
  return {
    sessionId: row.session_id,
    seq: row.seq,
    x: row.x,
    y: row.y,
    width: row.width,
    hue: row.hue,
    lightness: row.lightness,
    saturation: row.saturation,
    alpha: row.alpha
  };
}

export function createStore({ databasePath }) {
  if (databasePath !== ':memory:') mkdirSync(path.dirname(databasePath), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec(SCHEMA);

  const getParticipant = db.prepare('SELECT * FROM participants WHERE id = ?');
  const getSession = db.prepare('SELECT * FROM sessions WHERE id = ?');
  const getPoint = db.prepare(`
    SELECT session_id, seq, x, y, width, hue, lightness, saturation, alpha
    FROM points WHERE session_id = ? AND seq = ?
  `);

  return {
    addParticipant({ deviceHash, ipHash, joinedAt, cooldownUntil }) {
      const result = db.prepare(`
        INSERT INTO participants (device_hash, ip_hash, joined_at, cooldown_until)
        VALUES (?, ?, ?, ?)
      `).run(deviceHash, ipHash, joinedAt, cooldownUntil);
      return participantFromRow(getParticipant.get(Number(result.lastInsertRowid)));
    },

    latestDeviceParticipant(deviceHash, since = 0) {
      const row = db.prepare(`
        SELECT * FROM participants
        WHERE device_hash = ? AND joined_at >= ?
        ORDER BY joined_at DESC, id DESC LIMIT 1
      `).get(deviceHash, since);
      return participantFromRow(row);
    },

    countIpJoinsSince(ipHash, since) {
      const row = db.prepare(`
        SELECT COUNT(*) AS count FROM participants WHERE ip_hash = ? AND joined_at >= ?
      `).get(ipHash, since);
      return Number(row.count);
    },

    createSession({ participantId, joinedAt }) {
      const result = db.prepare(`
        INSERT INTO sessions (participant_id, status, joined_at) VALUES (?, 'queued', ?)
      `).run(participantId, joinedAt);
      return sessionFromRow(getSession.get(Number(result.lastInsertRowid)));
    },

    latestDeviceSession(deviceHash) {
      const row = db.prepare(`
        SELECT sessions.* FROM sessions
        JOIN participants ON participants.id = sessions.participant_id
        WHERE participants.device_hash = ?
        ORDER BY sessions.joined_at DESC, sessions.id DESC LIMIT 1
      `).get(deviceHash);
      return sessionFromRow(row);
    },

    activeSession() {
      const row = db.prepare(`
        SELECT * FROM sessions WHERE status = 'active' ORDER BY id DESC LIMIT 1
      `).get();
      return sessionFromRow(row);
    },

    queuedSessions() {
      return db.prepare(`
        SELECT * FROM sessions WHERE status = 'queued' ORDER BY joined_at, id
      `).all().map(sessionFromRow);
    },

    startSession({ sessionId, tokenHash, startedAt, endsAt, heartbeatAt }) {
      db.prepare(`
        UPDATE sessions
        SET status = 'active', token_hash = ?, started_at = ?, ends_at = ?, heartbeat_at = ?, finished_at = NULL
        WHERE id = ?
      `).run(tokenHash, startedAt, endsAt, heartbeatAt, sessionId);
      return sessionFromRow(getSession.get(sessionId));
    },

    touchSession(sessionId, heartbeatAt) {
      db.prepare('UPDATE sessions SET heartbeat_at = ? WHERE id = ?').run(heartbeatAt, sessionId);
    },

    finishSession(sessionId, finishedAt) {
      db.prepare(`
        UPDATE sessions SET status = 'finished', finished_at = ? WHERE id = ?
      `).run(finishedAt, sessionId);
    },

    appendPoint({ sessionId, seq, point, createdAt }) {
      db.prepare(`
        INSERT INTO points
          (session_id, seq, x, y, width, hue, lightness, saturation, alpha, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(session_id, seq) DO NOTHING
      `).run(
        sessionId,
        seq,
        point.x,
        point.y,
        point.width,
        point.hue,
        point.lightness,
        point.saturation,
        point.alpha,
        createdAt
      );
      return pointFromRow(getPoint.get(sessionId, seq));
    },

    allPoints() {
      return db.prepare(`
        SELECT session_id, seq, x, y, width, hue, lightness, saturation, alpha
        FROM points ORDER BY id
      `).all().map(pointFromRow);
    },

    lastPoint() {
      return pointFromRow(db.prepare(`
        SELECT session_id, seq, x, y, width, hue, lightness, saturation, alpha
        FROM points ORDER BY id DESC LIMIT 1
      `).get());
    },

    healthCheck() {
      return db.prepare('SELECT 1 AS ok').get().ok === 1;
    },

    close() {
      db.close();
    }
  };
}
