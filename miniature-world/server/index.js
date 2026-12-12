import { createWorldService } from './world-service.js';
import { startServer } from './static-server.js';

const service = createWorldService({ dataDir: new URL('../data/', import.meta.url) });
await service.init();

const { url } = await startServer({
  port: Number(process.env.PORT || 4318),
  host: process.env.HOST || '127.0.0.1',
  worldService: service,
  publicDir: new URL('../public/', import.meta.url),
  sharedDir: new URL('../shared/', import.meta.url)
});

console.log(`Mirror City running at ${url}`);
service.refresh().catch((error) => {
  console.error('[miniature-world] refresh failed', error.message);
});
