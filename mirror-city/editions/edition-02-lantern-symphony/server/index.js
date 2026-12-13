import { createPerspectiveService } from './world-service.js';
import { collectChinaGermanyNews, collectGermanyChinaNews } from './sources.js';
import { buildCnDeSnapshot, buildDeCnSnapshot } from './theme-engine.js';
import { validateCnDeSnapshot, validateDeCnSnapshot } from './snapshot.js';
import { CN_DE_PROFILE, DE_CN_PROFILE } from './profiles.js';
import { handler as createViewHandler } from './static-server.js';
import { startLanternSymphonyServer } from './app.js';

const cnDe = createPerspectiveService({
  dataDir: new URL('../data/cn-de/', import.meta.url),
  demoUrl: new URL('../data/demo-cn-de.json', import.meta.url),
  profile: CN_DE_PROFILE,
  collect: collectChinaGermanyNews,
  build: buildCnDeSnapshot,
  validate: validateCnDeSnapshot
});
const deCn = createPerspectiveService({
  dataDir: new URL('../data/de-cn/', import.meta.url),
  demoUrl: new URL('../data/demo-de-cn.json', import.meta.url),
  profile: DE_CN_PROFILE,
  collect: collectGermanyChinaNews,
  build: buildDeCnSnapshot,
  validate: validateDeCnSnapshot
});

await Promise.all([cnDe.init(), deCn.init()]);

const lanternHandler = createViewHandler({ service: cnDe, publicDir: new URL('../public/lantern/', import.meta.url) });
const scoreHandler = createViewHandler({ service: deCn, publicDir: new URL('../public/score/', import.meta.url) });

const { url } = await startLanternSymphonyServer({
  port: Number(process.env.PORT || 4319),
  host: process.env.HOST || '127.0.0.1',
  mounts: [
    { prefix: '/lantern', handler: lanternHandler },
    { prefix: '/score', handler: scoreHandler }
  ],
  shellDir: new URL('../public/shell/', import.meta.url),
  sharedDir: new URL('../../../shared/', import.meta.url),
  health: () => ({ cnDe: cnDe.getHealth(), deCn: deCn.getHealth() })
});

console.log(`Lantern / Symphony running at ${url}`);
void Promise.allSettled([cnDe.refresh(), deCn.refresh()]);
