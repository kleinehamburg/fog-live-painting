import { createPerspectiveService } from './world-service.js';
import { collectChinaRussiaNews, collectRussiaChinaNews } from './sources.js';
import { buildCnRuSnapshot, buildRuCnSnapshot } from './theme-engine.js';
import { validateCnRuSnapshot, validateRuCnSnapshot } from './snapshot.js';
import { CN_RU_PROFILE, RU_CN_PROFILE } from './profiles.js';
import { handler as createViewHandler } from './static-server.js';
import { startEdition03Server } from './app.js';

const paper = createPerspectiveService({ dataDir: new URL('../data/cn-ru/', import.meta.url), demoUrl: new URL('../data/demo-cn-ru.json', import.meta.url), profile: CN_RU_PROFILE, collect: collectChinaRussiaNews, build: buildCnRuSnapshot, validate: validateCnRuSnapshot });
const composition = createPerspectiveService({ dataDir: new URL('../data/ru-cn/', import.meta.url), demoUrl: new URL('../data/demo-ru-cn.json', import.meta.url), profile: RU_CN_PROFILE, collect: collectRussiaChinaNews, build: buildRuCnSnapshot, validate: validateRuCnSnapshot });
await Promise.all([paper.init(), composition.init()]);
const paperHandler = createViewHandler({ service: paper, publicDir: new URL('../public/paper/', import.meta.url) });
const compositionHandler = createViewHandler({ service: composition, publicDir: new URL('../public/composition/', import.meta.url) });
const { url } = await startEdition03Server({ port: Number(process.env.PORT || 4321), host: process.env.HOST || '127.0.0.1', mounts: [{ prefix: '/paper', handler: paperHandler }, { prefix: '/composition', handler: compositionHandler }], shellDir: new URL('../public/shell/', import.meta.url), sharedDir: new URL('../../../shared/', import.meta.url), health: () => ({ paper: paper.getHealth(), composition: composition.getHealth() }) });
console.log(`Cut / Composition running at ${url}`);
void Promise.allSettled([paper.refresh(), composition.refresh()]);
