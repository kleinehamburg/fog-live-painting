import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHttpServer } from './http-app.js';
import { createStore } from './sqlite-store.js';
import { createEligibility } from './eligibility.js';
import { createRoomService } from './room-service.js';
import { createSseHub } from './sse-hub.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
const devMode = process.env.DEV_MODE === '1';
const dataDir = process.env.DATA_DIR || path.join(projectRoot, 'data');
const ipHashSecret = process.env.IP_HASH_SECRET || (devMode ? 'voice-trace-local-ip-secret' : null);
const cookieSecret = process.env.COOKIE_SECRET || ipHashSecret;

if (!ipHashSecret) {
  throw new Error('IP_HASH_SECRET is required outside DEV_MODE');
}

const store = createStore({ databasePath: path.join(dataDir, 'voice-trace.sqlite') });
const hub = createSseHub();
const room = createRoomService({
  store,
  eligibility: createEligibility({ store }),
  onEvent: (event, payload) => hub.broadcast(event, payload)
});
const server = createHttpServer({
  rootDir: projectRoot,
  room,
  store,
  hub,
  cookieSecret,
  ipHashSecret,
  trustProxy: process.env.TRUST_PROXY === '1',
  devMode,
  log: (message) => console.warn(message)
});

const timer = setInterval(() => room.tick(), 250);
timer.unref?.();

function shutdown() {
  clearInterval(timer);
  hub.close();
  server.close(() => {
    store.close();
    process.exit(0);
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

server.listen(port, host, () => {
  console.log(`《声迹》Voice Trace: http://${host}:${port}`);
  console.log(`Data: ${path.join(dataDir, 'voice-trace.sqlite')}`);
  if (devMode) console.log('Development mode enabled; use ?dev=1 for an isolated simulated identity.');
});
