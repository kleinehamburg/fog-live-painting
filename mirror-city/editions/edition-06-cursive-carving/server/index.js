import { createPerspectiveService } from './world-service.js';
import { collectChinaAfricaNews, collectAfricaChinaNews } from './sources.js';
import { buildCnAfSnapshot, buildAfCnSnapshot } from './theme-engine.js';
import { validateCnAfSnapshot, validateAfCnSnapshot } from './snapshot.js';
import { CN_AF_PROFILE, AF_CN_PROFILE } from './profiles.js';
import { handler as createViewHandler } from './static-server.js';
import { startEdition06Server } from './app.js';

const cursive = createPerspectiveService({
  dataDir: new URL('../data/cn-af/', import.meta.url),
  demoUrl: new URL('../data/demo-cn-af.json', import.meta.url),
  profile: CN_AF_PROFILE,
  collect: collectChinaAfricaNews,
  build: buildCnAfSnapshot,
  validate: validateCnAfSnapshot
});
const carving = createPerspectiveService({
  dataDir: new URL('../data/af-cn/', import.meta.url),
  demoUrl: new URL('../data/demo-af-cn.json', import.meta.url),
  profile: AF_CN_PROFILE,
  collect: collectAfricaChinaNews,
  build: buildAfCnSnapshot,
  validate: validateAfCnSnapshot
});
await Promise.all([cursive.init(), carving.init()]);
const cursiveHandler = createViewHandler({ service: cursive, publicDir: new URL('../public/cursive/', import.meta.url) });
const carvingHandler = createViewHandler({ service: carving, publicDir: new URL('../public/carving/', import.meta.url) });
const { url } = await startEdition06Server({
  port: Number(process.env.PORT || 4324),
  host: process.env.HOST || '127.0.0.1',
  mounts: [{ prefix: '/cursive', handler: cursiveHandler }, { prefix: '/carving', handler: carvingHandler }],
  shellDir: new URL('../public/shell/', import.meta.url),
  sharedDir: new URL('../../../shared/', import.meta.url),
  health: () => ({ cursive: cursive.getHealth(), carving: carving.getHealth() })
});
console.log(`Cursive / Carving running at ${url}`);
void Promise.allSettled([cursive.refresh(), carving.refresh()]);
