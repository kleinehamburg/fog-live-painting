import { createPerspectiveService } from './world-service.js';
import { collectChinaSpainNews, collectSpainChinaNews } from './sources.js';
import { buildCnEsSnapshot, buildEsCnSnapshot } from './theme-engine.js';
import { validateCnEsSnapshot, validateEsCnSnapshot } from './snapshot.js';
import { CN_ES_PROFILE, ES_CN_PROFILE } from './profiles.js';
import { handler as createViewHandler } from './static-server.js';
import { startEdition09Server } from './app.js';

const dougong = createPerspectiveService({
  dataDir: new URL('../data/cn-es/', import.meta.url),
  demoUrl: new URL('../data/demo-cn-es.json', import.meta.url),
  profile: CN_ES_PROFILE,
  collect: collectChinaSpainNews,
  build: buildCnEsSnapshot,
  validate: validateCnEsSnapshot
});
const gaudi = createPerspectiveService({
  dataDir: new URL('../data/es-cn/', import.meta.url),
  demoUrl: new URL('../data/demo-es-cn.json', import.meta.url),
  profile: ES_CN_PROFILE,
  collect: collectSpainChinaNews,
  build: buildEsCnSnapshot,
  validate: validateEsCnSnapshot
});
await Promise.all([dougong.init(), gaudi.init()]);
const dougongHandler = createViewHandler({ service: dougong, publicDir: new URL('../public/dougong/', import.meta.url) });
const gaudiHandler = createViewHandler({ service: gaudi, publicDir: new URL('../public/gaudi/', import.meta.url) });
const { url } = await startEdition09Server({
  port: Number(process.env.PORT || 4327),
  host: process.env.HOST || '127.0.0.1',
  mounts: [{ prefix: '/dougong', handler: dougongHandler }, { prefix: '/gaudi', handler: gaudiHandler }],
  shellDir: new URL('../public/shell/', import.meta.url),
  sharedDir: new URL('../../../shared/', import.meta.url),
  health: () => ({ dougong: dougong.getHealth(), gaudi: gaudi.getHealth() })
});
console.log(`Dougong / Gaudí running at ${url}`);
void Promise.allSettled([dougong.refresh(), gaudi.refresh()]);
