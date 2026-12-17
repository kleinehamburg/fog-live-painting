import { createPerspectiveService } from './world-service.js';
import { collectChinaItalyNews, collectItalyChinaNews } from './sources.js';
import { buildCnItSnapshot, buildItCnSnapshot } from './theme-engine.js';
import { validateCnItSnapshot, validateItCnSnapshot } from './snapshot.js';
import { CN_IT_PROFILE, IT_CN_PROFILE } from './profiles.js';
import { handler as createViewHandler } from './static-server.js';
import { startEdition08Server } from './app.js';

const mask = createPerspectiveService({
  dataDir: new URL('../data/cn-it/', import.meta.url),
  demoUrl: new URL('../data/demo-cn-it.json', import.meta.url),
  profile: CN_IT_PROFILE,
  collect: collectChinaItalyNews,
  build: buildCnItSnapshot,
  validate: validateCnItSnapshot
});
const opera = createPerspectiveService({
  dataDir: new URL('../data/it-cn/', import.meta.url),
  demoUrl: new URL('../data/demo-it-cn.json', import.meta.url),
  profile: IT_CN_PROFILE,
  collect: collectItalyChinaNews,
  build: buildItCnSnapshot,
  validate: validateItCnSnapshot
});
await Promise.all([mask.init(), opera.init()]);
const maskHandler = createViewHandler({ service: mask, publicDir: new URL('../public/mask/', import.meta.url) });
const operaHandler = createViewHandler({ service: opera, publicDir: new URL('../public/opera/', import.meta.url) });
const { url } = await startEdition08Server({
  port: Number(process.env.PORT || 4326),
  host: process.env.HOST || '127.0.0.1',
  mounts: [{ prefix: '/mask', handler: maskHandler }, { prefix: '/opera', handler: operaHandler }],
  shellDir: new URL('../public/shell/', import.meta.url),
  sharedDir: new URL('../../../shared/', import.meta.url),
  health: () => ({ mask: mask.getHealth(), opera: opera.getHealth() })
});
console.log(`Mask / Aria running at ${url}`);
void Promise.allSettled([mask.refresh(), opera.refresh()]);
