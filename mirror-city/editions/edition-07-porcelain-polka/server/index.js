import { createPerspectiveService } from './world-service.js';
import { collectChinaJapanNews, collectJapanChinaNews } from './sources.js';
import { buildCnJpSnapshot, buildJpCnSnapshot } from './theme-engine.js';
import { validateCnJpSnapshot, validateJpCnSnapshot } from './snapshot.js';
import { CN_JP_PROFILE, JP_CN_PROFILE } from './profiles.js';
import { handler as createViewHandler } from './static-server.js';
import { startEdition07Server } from './app.js';

const porcelain = createPerspectiveService({
  dataDir: new URL('../data/cn-jp/', import.meta.url),
  demoUrl: new URL('../data/demo-cn-jp.json', import.meta.url),
  profile: CN_JP_PROFILE,
  collect: collectChinaJapanNews,
  build: buildCnJpSnapshot,
  validate: validateCnJpSnapshot
});
const polka = createPerspectiveService({
  dataDir: new URL('../data/jp-cn/', import.meta.url),
  demoUrl: new URL('../data/demo-jp-cn.json', import.meta.url),
  profile: JP_CN_PROFILE,
  collect: collectJapanChinaNews,
  build: buildJpCnSnapshot,
  validate: validateJpCnSnapshot
});
await Promise.all([porcelain.init(), polka.init()]);
const porcelainHandler = createViewHandler({ service: porcelain, publicDir: new URL('../public/porcelain/', import.meta.url) });
const polkaHandler = createViewHandler({ service: polka, publicDir: new URL('../public/polka/', import.meta.url) });
const { url } = await startEdition07Server({
  port: Number(process.env.PORT || 4325),
  host: process.env.HOST || '127.0.0.1',
  mounts: [{ prefix: '/porcelain', handler: porcelainHandler }, { prefix: '/polka', handler: polkaHandler }],
  shellDir: new URL('../public/shell/', import.meta.url),
  sharedDir: new URL('../../../shared/', import.meta.url),
  health: () => ({ porcelain: porcelain.getHealth(), polka: polka.getHealth() })
});
console.log(`Porcelain / Polka running at ${url}`);
void Promise.allSettled([porcelain.refresh(), polka.refresh()]);
