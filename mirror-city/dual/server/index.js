import { createWorldService } from '../../../miniature-world/server/world-service.js';
import { createRequestHandler as createInkHandler } from '../../../miniature-world/server/static-server.js';
import { createEdition02Service } from '../../editions/edition-02/server/world-service.js';
import { handler as createDripHandler } from '../../editions/edition-02/server/static-server.js';
import { startDualServer } from './app.js';

const ink = createWorldService({ dataDir: new URL('../data/ink/', import.meta.url) });
const drip = createEdition02Service({ dataDir: new URL('../data/drip/', import.meta.url) });
await Promise.all([ink.init(), drip.init()]);

const inkHandler = createInkHandler({
  worldService: ink,
  publicDir: new URL('../../../miniature-world/public/', import.meta.url),
  sharedDir: new URL('../../../miniature-world/shared/', import.meta.url)
});
const dripHandler = createDripHandler({
  service: drip,
  publicDir: new URL('../../editions/edition-02/public/', import.meta.url)
});

const { url } = await startDualServer({
  port: Number(process.env.PORT || 4318),
  host: process.env.HOST || '127.0.0.1',
  inkHandler,
  dripHandler,
  shellDir: new URL('../public/', import.meta.url),
  sharedDir: new URL('../../../miniature-world/shared/', import.meta.url),
  services: { ink, drip }
});

console.log(`Dual Mirror running at ${url}`);
void Promise.allSettled([ink.refresh({ force: true }), drip.refresh()]);
