import { createPerspectiveService } from './world-service.js';
import { collectChinaEgyptNews, collectEgyptChinaNews } from './sources.js';
import { buildCnEgSnapshot, buildEgCnSnapshot } from './theme-engine.js';
import { validateCnEgSnapshot, validateEgCnSnapshot } from './snapshot.js';
import { CN_EG_PROFILE, EG_CN_PROFILE } from './profiles.js';
import { handler as createViewHandler } from './static-server.js';
import { startEdition10Server } from './app.js';

const guzheng = createPerspectiveService({
  dataDir: new URL('../data/cn-eg/', import.meta.url),
  demoUrl: new URL('../data/demo-cn-eg.json', import.meta.url),
  profile: CN_EG_PROFILE,
  collect: collectChinaEgyptNews,
  build: buildCnEgSnapshot,
  validate: validateCnEgSnapshot
});
const egypt = createPerspectiveService({
  dataDir: new URL('../data/eg-cn/', import.meta.url),
  demoUrl: new URL('../data/demo-eg-cn.json', import.meta.url),
  profile: EG_CN_PROFILE,
  collect: collectEgyptChinaNews,
  build: buildEgCnSnapshot,
  validate: validateEgCnSnapshot
});
await Promise.all([guzheng.init(), egypt.init()]);
const guzhengHandler = createViewHandler({ service: guzheng, publicDir: new URL('../public/guzheng/', import.meta.url) });
const egyptHandler = createViewHandler({ service: egypt, publicDir: new URL('../public/egypt/', import.meta.url) });
const { url } = await startEdition10Server({
  port: Number(process.env.PORT || 4328),
  host: process.env.HOST || '127.0.0.1',
  mounts: [{ prefix: '/guzheng', handler: guzhengHandler }, { prefix: '/egypt', handler: egyptHandler }],
  shellDir: new URL('../public/shell/', import.meta.url),
  sharedDir: new URL('../../../shared/', import.meta.url),
  health: () => ({ guzheng: guzheng.getHealth(), egypt: egypt.getHealth() })
});
console.log(`Strings / Sun running at ${url}`);
void Promise.allSettled([guzheng.refresh(), egypt.refresh()]);
