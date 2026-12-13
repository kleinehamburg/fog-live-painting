# Dual Mirror Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Combine the existing ink and drip Mirror City experiences into one Edition 01 application with a two-perspective toggle, while reserving Edition 02 for a future work.

**Architecture:** A new `mirror-city/dual` service mounts the existing ink and drip request handlers under `/ink` and `/drip`, serves a shared 16:9 shell, and exposes an aggregate health endpoint. Existing renderer pages become mount-safe through relative asset and API URLs; the suite and edition registry expose only the combined Edition 01.

**Tech Stack:** Node.js 20+, native `node:http`, native `node:test`, HTML/CSS/ES modules, existing Canvas renderers.

**Spec:** `docs/superpowers/specs/2026-12-13-dual-mirror-design.md`

## Global Constraints

- Combined title: `Dual Mirror`.
- Toggle labels: `CHINA → UNITED STATES` and `UNITED STATES → CHINA`.
- Edition 01 remains active; Editions 02–10 are `COMING SOON`.
- Combined local port remains `4318`.
- UI language remains English.
- Ink perspective preserves Chinese source text and ink-firework dissolve.
- Drip perspective preserves English source text and paint-rain dissolve.
- Do not merge the two artistic styles or news sources.
- Do not introduce a new public local port.
- Preserve Fog and Voice Trace behavior.

## Review Focus

- A mounted renderer must never call root `/api/*`; that would hit the shell service instead of its own API.
- Failure of one news service must not prevent the other renderer or the shell from loading.
- An unknown or missing `perspective` query value must resolve to `cn-us` without breaking the toggle.
- The suite must not present Edition 02 as active after the combined edition is introduced.
- Both renderer documents must continue working when served at their original root paths.

---

### Task 1: Make Both Renderers Mount-Safe

**Files:**
- Modify: `miniature-world/public/index.html:8,109`
- Modify: `miniature-world/public/client.js:19-27`
- Modify: `mirror-city/editions/edition-02/public/index.html:1`
- Modify: `mirror-city/editions/edition-02/public/main.js:10-14`
- Modify: `miniature-world/test/public-contract.test.js:24-28`
- Create: `mirror-city/editions/edition-02/test/public-contract.test.js`

**Interfaces:**
- Consumes: browser URL semantics; relative URLs resolve against the document path.
- Produces: root-compatible and prefix-compatible renderer URLs under `/ink/` and `/drip/`.

- [ ] **Step 1: Update the ink public-contract test to require relative module loading**

```js
assert.match(html, /src="\.\/main\.js(?:\?[^\"]+)?"/);
assert.match(html, /href="\.\/styles\.css"/);
```

- [ ] **Step 2: Add a drip public-contract test**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const main = await readFile(new URL('../public/main.js', import.meta.url), 'utf8');

test('drip renderer assets and APIs work when mounted under a prefix', () => {
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/main\.js\?v=7"/);
  assert.match(main, /fetch\(`\.\/\$\{path\.replace/);
  assert.doesNotMatch(main, /fetch\('\/api/);
});
```

- [ ] **Step 3: Run the tests and verify they fail**

Run: `node --test miniature-world/test/public-contract.test.js mirror-city/editions/edition-02/test/public-contract.test.js`

Expected: FAIL because both pages still use root-absolute assets and the drip client still fetches root APIs.

- [ ] **Step 4: Change ink assets and API calls to relative URLs**

In `miniature-world/public/index.html` use:

```html
<link rel="stylesheet" href="./styles.css">
<script type="module" src="./main.js?v=8"></script>
```

In `miniature-world/public/client.js` use:

```js
export function getWorld() {
  return requestJson('./api/world');
}

export function refreshWorld() {
  return requestJson('./api/refresh', { method: 'POST' });
}

export function getDemo() {
  return requestJson('./api/world?demo=1');
}
```

- [ ] **Step 5: Change drip assets and API normalization to relative URLs**

In `mirror-city/editions/edition-02/public/index.html` use:

```html
<link rel="stylesheet" href="./styles.css">
<script type="module" src="./main.js?v=7"></script>
```

Replace the drip API helper with:

```js
async function api(path,opt){const r=await fetch(`./${path.replace(/^\/+/,'')}`,opt);return r.json()}
```

- [ ] **Step 6: Run both public-contract tests and the existing renderer tests**

Run: `node --test miniature-world/test/public-contract.test.js mirror-city/editions/edition-02/test/public-contract.test.js mirror-city/editions/edition-02/test/paint-rain.test.js mirror-city/editions/edition-02/test/keyword-motion.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add miniature-world/public miniature-world/test/public-contract.test.js \
  mirror-city/editions/edition-02/public \
  mirror-city/editions/edition-02/test/public-contract.test.js
git commit -m "refactor: make Mirror City renderers mount-safe"
```

---

### Task 2: Build the Dual Server and Route Mounts

**Files:**
- Create: `mirror-city/dual/package.json`
- Create: `mirror-city/dual/server/app.js`
- Create: `mirror-city/dual/server/index.js`
- Create: `mirror-city/dual/test/app.test.js`

**Interfaces:**
- Consumes: existing ink request handler `createRequestHandler({ worldService, publicDir, sharedDir })` and drip handler factory `handler({ service, publicDir })`.
- Produces: `createDualHandler({ inkHandler, dripHandler, shellDir, services })` and `startDualServer(options)`.
- Produces: `/ink/*`, `/drip/*`, `/api/health`, and shell static routes.

- [ ] **Step 1: Write failing route and failure-isolation tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createDualHandler } from '../server/app.js';

const shellDir = await mkdtemp(join(tmpdir(), 'dual-shell-'));
await writeFile(join(shellDir, 'index.html'), '<h1>DUAL MIRROR</h1>');

const jsonHandler = (payload) => async (req, res) => {
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify(payload));
};

async function withServer(run) {
  const server = createServer(createDualHandler({
    inkHandler: jsonHandler({ perspective: 'cn-us' }),
    dripHandler: jsonHandler({ perspective: 'us-cn' }),
    shellDir,
    services: {
      ink: { getHealth: () => ({ status: 'live' }) },
      drip: { getHealth: () => ({ status: 'cached' }) }
    }
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try { await run(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise((resolve) => server.close(resolve)); }
}

test('mounts each renderer under its own prefix', async () => {
  await withServer(async (base) => {
    assert.deepEqual(await (await fetch(`${base}/ink/api/world`)).json(), { perspective: 'cn-us' });
    assert.deepEqual(await (await fetch(`${base}/drip/api/world`)).json(), { perspective: 'us-cn' });
  });
});

test('combined health reports both perspectives', async () => {
  await withServer(async (base) => {
    const body = await (await fetch(`${base}/api/health`)).json();
    assert.equal(body.perspectives.ink.status, 'live');
    assert.equal(body.perspectives.drip.status, 'cached');
  });
});

test('a failing drip mount does not prevent the ink mount from answering', async () => {
  const server = createServer(createDualHandler({
    inkHandler: jsonHandler({ perspective: 'cn-us' }),
    dripHandler: async () => { throw new Error('DRIP_DOWN'); },
    shellDir,
    services: {
      ink: { getHealth: () => ({ status: 'live' }) },
      drip: { getHealth: () => ({ status: 'demo' }) }
    }
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/ink/api/world`)).status, 200);
    assert.equal((await fetch(`${base}/drip/api/world`)).status, 502);
    assert.equal((await fetch(`${base}/ink/api/world`)).status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `node --test mirror-city/dual/test/app.test.js`

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `server/app.js`.

- [ ] **Step 3: Implement `createDualHandler` and `startDualServer`**

Create `mirror-city/dual/server/app.js` with these exported functions and route rules:

```js
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'none'" };

function sendJson(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, { ...HEADERS, 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(body) });
  res.end(body);
}

async function dispatchMounted(req, res, url, prefix, handler) {
  if (url.pathname !== prefix && !url.pathname.startsWith(`${prefix}/`)) return false;
  if (url.pathname === prefix) {
    res.writeHead(308, { Location: `${prefix}/${url.search}` });
    res.end();
    return true;
  }
  const original = req.url;
  req.url = `${url.pathname.slice(prefix.length)}${url.search}`;
  try { await handler(req, res); }
  finally { req.url = original; }
  return true;
}

export function createDualHandler({ inkHandler, dripHandler, shellDir, services }) {
  const root = resolve(typeof shellDir === 'string' ? shellDir : fileURLToPath(shellDir));
  return async (req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    if (url.pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        status: 'dual',
        perspectives: { ink: services.ink.getHealth(), drip: services.drip.getHealth() }
      });
    }
    try {
      if (await dispatchMounted(req, res, url, '/ink', inkHandler)) return;
      if (await dispatchMounted(req, res, url, '/drip', dripHandler)) return;
    } catch (error) {
      if (!res.headersSent) return sendJson(res, 502, { code: 'PERSPECTIVE_UNAVAILABLE', message: error.message });
      return res.end();
    }
    if (!['GET', 'HEAD'].includes(req.method)) return sendJson(res, 405, { code: 'METHOD' });
    const relative = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
    const target = resolve(root, relative);
    if (target !== root && !target.startsWith(`${root}${sep}`)) return sendJson(res, 403, { code: 'FORBIDDEN' });
    try {
      const body = await readFile(target);
      res.writeHead(200, { ...HEADERS, 'content-type': MIME[extname(target)] || 'application/octet-stream', 'cache-control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch {
      sendJson(res, 404, { code: 'NOT_FOUND' });
    }
  };
}

export async function startDualServer({ port = 4318, host = '127.0.0.1', ...options }) {
  const server = createServer(createDualHandler(options));
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolveListen);
  });
  return { server, url: `http://${host}:${port}` };
}
```

- [ ] **Step 4: Create the combined service entry point**

Create `mirror-city/dual/server/index.js`:

```js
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
  services: { ink, drip }
});

console.log(`Dual Mirror running at ${url}`);
void Promise.allSettled([ink.refresh({ force: true }), drip.refresh()]);
```

Create `mirror-city/dual/package.json`:

```json
{"name":"mirror-city-dual","version":"1.0.0","private":true,"type":"module","scripts":{"start":"node server/index.js","test":"node --test"}}
```

- [ ] **Step 5: Run route tests and existing service tests**

Run: `node --test mirror-city/dual/test/app.test.js miniature-world/test/server.test.js mirror-city/test/edition-registry.test.js`

Expected: PASS, except registry tests still reflect the old two-active state until Task 4; if that file fails only on active-count assertions, continue to Task 4 and rerun there.

- [ ] **Step 6: Commit**

```bash
git add mirror-city/dual/package.json mirror-city/dual/server mirror-city/dual/test/app.test.js
git commit -m "feat: add Dual Mirror route composition"
```

---

### Task 3: Build the Perspective Shell

**Files:**
- Create: `mirror-city/dual/public/index.html`
- Create: `mirror-city/dual/public/styles.css`
- Create: `mirror-city/dual/public/perspective.js`
- Create: `mirror-city/dual/public/app.js`
- Create: `mirror-city/dual/test/shell.test.js`

**Interfaces:**
- Consumes: mounted renderers at `/ink/` and `/drip/`.
- Produces: `PERSPECTIVES`, `normalizePerspective(value)`, and the two-button 16:9 shell.

- [ ] **Step 1: Write failing shell tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizePerspective } from '../public/perspective.js';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');

test('shell exposes both perspectives and both renderer surfaces', () => {
  assert.match(html, /CHINA → UNITED STATES/);
  assert.match(html, /UNITED STATES → CHINA/);
  assert.match(html, /src="\/ink\/"/);
  assert.match(html, /src="\/drip\/"/);
  assert.equal((html.match(/data-perspective=/g) || []).length >= 4, true);
});

test('perspective query values are normalized', () => {
  assert.equal(normalizePerspective('us-cn'), 'us-cn');
  assert.equal(normalizePerspective('cn-us'), 'cn-us');
  assert.equal(normalizePerspective('unknown'), 'cn-us');
  assert.equal(normalizePerspective(null), 'cn-us');
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `node --test mirror-city/dual/test/shell.test.js`

Expected: FAIL because the shell files do not exist.

- [ ] **Step 3: Add the pure perspective helper**

Create `mirror-city/dual/public/perspective.js`:

```js
export const PERSPECTIVES = Object.freeze({
  'cn-us': { key: 'cn-us', label: 'CHINA → UNITED STATES', lens: 'Chinese media lens' },
  'us-cn': { key: 'us-cn', label: 'UNITED STATES → CHINA', lens: 'U.S. mainstream media lens' }
});

export function normalizePerspective(value) {
  return value === 'us-cn' ? 'us-cn' : 'cn-us';
}
```

- [ ] **Step 4: Add the 16:9 shell markup**

Create `mirror-city/dual/public/index.html` with a `dual-stage` containing two buttons, two iframes, and a polite announcer:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Dual Mirror · Two-Way Political Lens</title>
  <link rel="stylesheet" href="./styles.css">
</head>
<body>
  <main class="dual-stage">
    <div class="dual-identity">DUAL MIRROR · TWO-WAY POLITICAL LENS</div>
    <nav class="perspective-switch" role="group" aria-label="Choose a political perspective">
      <button type="button" data-perspective="cn-us" aria-pressed="true">
        <small>CHINESE MEDIA LENS</small><b>CHINA → UNITED STATES</b>
      </button>
      <button type="button" data-perspective="us-cn" aria-pressed="false">
        <small>U.S. MAINSTREAM MEDIA LENS</small><b>UNITED STATES → CHINA</b>
      </button>
    </nav>
    <section class="perspective-surfaces" aria-label="Dual Mirror perspectives">
      <iframe class="perspective-frame is-active" data-perspective="cn-us" src="/ink/" title="China to United States ink-wash perspective"></iframe>
      <iframe class="perspective-frame" data-perspective="us-cn" src="/drip/" title="United States to China drip-paint perspective"></iframe>
    </section>
    <p id="perspective-announcer" class="sr-only" aria-live="polite"></p>
  </main>
  <script type="module" src="./app.js"></script>
</body>
</html>
```

- [ ] **Step 5: Add shell styling and switching logic**

`styles.css` must keep a 16:9 stage, stack both iframes, place the control at top center, and use opacity/visibility transitions. Reduced motion uses an immediate change:

```css
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#111310;font-family:"Helvetica Neue",Arial,sans-serif}.dual-stage{position:relative;width:100vw;height:100vh}.perspective-surfaces{position:absolute;inset:0}.perspective-frame{position:absolute;inset:0;width:100%;height:100%;border:0;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .7s ease,visibility .7s}.perspective-frame.is-active{opacity:1;visibility:visible;pointer-events:auto}.dual-identity{position:absolute;top:14px;left:50%;transform:translateX(-50%);z-index:4;color:#f3eadb;background:#1b1d1acc;padding:5px 9px;font-size:8px;letter-spacing:.16em}.perspective-switch{position:absolute;top:40px;left:50%;transform:translateX(-50%);z-index:5;display:flex;border:1px solid #ffffff2e;background:#171916e6;padding:3px;backdrop-filter:blur(10px)}.perspective-switch button{appearance:none;border:0;background:transparent;color:#aaa69c;padding:8px 12px;cursor:pointer;text-align:left}.perspective-switch button[aria-pressed="true"]{background:#eee7d8;color:#171916}.perspective-switch small{display:block;font-size:7px;letter-spacing:.12em}.perspective-switch b{display:block;margin-top:2px;font-size:10px;letter-spacing:.06em}.perspective-switch button:focus-visible{outline:2px solid #e1b96b;outline-offset:2px}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}@media(prefers-reduced-motion:reduce){.perspective-frame{transition:none}}@media(max-width:720px){.dual-identity{display:none}.perspective-switch{top:8px}.perspective-switch button{padding:6px 8px}.perspective-switch b{font-size:8px}}
```

Create `app.js`:

```js
import { PERSPECTIVES, normalizePerspective } from './perspective.js';

const params = new URLSearchParams(location.search);
let current = normalizePerspective(params.get('perspective'));
const buttons = [...document.querySelectorAll('[data-perspective]')].filter((node) => node.tagName === 'BUTTON');
const frames = [...document.querySelectorAll('iframe[data-perspective]')];
const announcer = document.querySelector('#perspective-announcer');

function setPerspective(next, updateUrl = true) {
  current = normalizePerspective(next);
  buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.perspective === current)));
  frames.forEach((frame) => frame.classList.toggle('is-active', frame.dataset.perspective === current));
  const perspective = PERSPECTIVES[current];
  if (updateUrl) history.replaceState(null, '', `?perspective=${current}`);
  announcer.textContent = `${perspective.label}. ${perspective.lens}.`;
}

buttons.forEach((button) => button.addEventListener('click', () => setPerspective(button.dataset.perspective)));
window.addEventListener('keydown', (event) => {
  if (event.key === '1') setPerspective('cn-us');
  if (event.key === '2') setPerspective('us-cn');
});
setPerspective(current, false);
```

- [ ] **Step 6: Run shell tests and the route tests together**

Run: `node --test mirror-city/dual/test/app.test.js mirror-city/dual/test/shell.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/dual/public mirror-city/dual/test/shell.test.js
git commit -m "feat: add Dual Mirror perspective shell"
```

---

### Task 4: Reserve Edition 02 and Update the Ten-Lens Suite

**Files:**
- Modify: `mirror-city/core/edition-registry.js:1-19`
- Modify: `mirror-city/test/edition-registry.test.js:2-11`
- Modify: `mirror-city/suite/server.js:6-24`
- Modify: `mirror-city/suite/public/index.html:1`
- Modify: `mirror-city/suite/public/suite.js:4-31`
- Modify: `mirror-city/suite/public/styles.css:1`
- Modify: `render.yaml:35-84`

**Interfaces:**
- Consumes: combined Edition 01 at local port `4318`.
- Produces: one active edition and nine coming-soon entries; suite data containing only Edition 01's URL.

- [ ] **Step 1: Update registry tests first**

```js
test('registry contains one active combined edition and nine reserved lenses', () => {
  assert.equal(EDITIONS.length, 10);
  assert.deepEqual(getActiveEditions().map((edition) => edition.id), ['edition-01']);
  assert.equal(getEdition('edition-01').title, 'Dual Mirror');
  assert.equal(getEdition('edition-01').port, 4318);
  assert.equal(getEdition('edition-02').status, 'coming-soon');
});

test('only the combined local edition can be embedded', () => {
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4318/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4319/'), false);
});
```

- [ ] **Step 2: Run the registry test and verify it fails**

Run: `node --test mirror-city/test/edition-registry.test.js`

Expected: FAIL because Edition 01 still has its old title and Edition 02 is still active.

- [ ] **Step 3: Replace the registry with one active edition and nine reserved entries**

```js
export const EDITIONS = [
  { id: 'edition-01', number: 1, title: 'Dual Mirror', lens: 'Two-way political lens', subject: 'United States / China', port: 4318, status: 'active', visualStyle: 'ink-and-drip dual map', dissolveStyle: 'ink fireworks and paint rain' },
  ...Array.from({ length: 9 }, (_, index) => ({
    id: `edition-${String(index + 2).padStart(2, '0')}`,
    number: index + 2,
    title: index === 0 ? 'Reserved Lens 2' : `Reserved Lens ${index + 2}`,
    lens: 'Reserved lens',
    subject: 'Reserved subject',
    port: 4319 + index,
    status: 'coming-soon',
    visualStyle: 'reserved',
    dissolveStyle: 'reserved'
  }))
];
```

Keep the existing `getEdition`, `getActiveEditions`, and `isAllowedEditionUrl` exports unchanged.

- [ ] **Step 4: Make the suite resolve only the combined edition URL**

In `mirror-city/suite/server.js`, use:

```js
const publicEditions = EDITIONS.map((edition) => ({
  ...edition,
  url: edition.number === 1 ? process.env.EDITION_01_URL || 'http://127.0.0.1:4318/' : null
}));
```

In `render.yaml`, set the Edition 01 service root and start command to the combined app:

```yaml
  - type: web
    name: mirror-city-edition-01
    runtime: node
    plan: free
    region: singapore
    rootDir: mirror-city/dual
    buildCommand: npm install --omit=dev --no-audit --no-fund
    startCommand: node server/index.js
```

Remove `EDITION_02_URL` from the suite environment. Keep the Edition 02 service definition for now as the preserved lab renderer; it is not referenced by the suite.

- [ ] **Step 5: Update suite labels and thumbnails**

In `mirror-city/suite/public/index.html`, change the footer to:

```html
<span>1 ACTIVE · 9 COMING SOON</span>
```

In `suite.js`, render Edition 01 as a split thumbnail: ink brush marks on the left and four drip strokes on the right. For coming-soon entries, keep the grey circle and `COMING SOON` label. Update `select(index)` so coming-soon lenses can be highlighted without changing the active iframe:

```js
function select(index){
  selected=index;const e=editions[index];
  if(e.status==='active')frame.src=e.url;
  document.querySelector('#lens').textContent=`Lens: ${e.lens}`;
  document.querySelector('#subject').textContent=`Subject: ${e.subject}`;
  document.querySelector('#editionNo').textContent=`EDITION ${String(e.number).padStart(2,'0')}`;
  document.querySelector('#editionTitle').textContent=e.title;
  document.querySelector('#editionStyle').textContent=e.status==='active'?e.visualStyle.replaceAll('-',' '):'COMING SOON';
  render();
}
```

Keep the existing rotation angle and highlight/dim CSS.

- [ ] **Step 6: Run registry and suite-contract tests**

Run: `node --test mirror-city/test/edition-registry.test.js mirror-city/test/lens-geometry.test.js`

Expected: PASS. Manually inspect the suite HTML source and confirm it contains `1 ACTIVE · 9 COMING SOON`.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/core/edition-registry.js mirror-city/test/edition-registry.test.js \
  mirror-city/suite render.yaml
git commit -m "feat: reserve Edition 02 for the next lens"
```

---

### Task 5: End-to-End Verification and Public Deployment

**Files:**
- Modify: `docs/superpowers/specs/2026-12-13-dual-mirror-design.md` only if implementation reveals a necessary correction.
- Verify: `render.yaml`
- Verify: `mirror-city/dual/**`

**Interfaces:**
- Consumes: all preceding tasks.
- Produces: a verified local combined service and a Render deployment serving the suite through combined Edition 01.

- [ ] **Step 1: Run the complete test suite outside the sandbox**

Run: `node --test`

Expected: all tests pass, including the existing Fog and Voice Trace suites.

- [ ] **Step 2: Launch the combined service on an isolated verification port**

Run: `PORT=4398 HOST=127.0.0.1 node mirror-city/dual/server/index.js`

Expected: log `Dual Mirror running at http://127.0.0.1:4398`.

- [ ] **Step 3: Verify both mounted APIs and the shell**

Run:

```bash
curl -sS http://127.0.0.1:4398/api/health
curl -sS http://127.0.0.1:4398/ink/api/world
curl -sS http://127.0.0.1:4398/drip/api/world
curl -sS http://127.0.0.1:4398/ | rg 'CHINA → UNITED STATES|UNITED STATES → CHINA'
```

Expected: health reports both perspectives, both world endpoints return their respective snapshots, and the shell contains both toggle labels.

- [ ] **Step 4: Verify the original root renderer tests still pass**

Run: `node --test miniature-world/test/public-contract.test.js miniature-world/test/server.test.js mirror-city/editions/edition-02/test`

Expected: PASS.

- [ ] **Step 5: Commit any verification adjustments**

```bash
git add mirror-city/dual render.yaml mirror-city/suite mirror-city/core miniature-world mirror-city/editions/edition-02
git commit -m "test: verify Dual Mirror integration"
```

If no files changed, skip this commit.

- [ ] **Step 6: Deploy to GitHub main and Render**

Fetch the latest main, rebase, push, then update the existing Render `mirror-city-edition-01` service root directory to `mirror-city/dual` with start command `node server/index.js`.

```bash
git fetch origin main
git rebase origin/main
git push origin HEAD:main HEAD:mirror-city-public
```

Expected: Render builds the combined service and the suite continues to point to the same Edition 01 URL.

- [ ] **Step 7: Verify public behavior**

Open `https://mirror-city-suite.onrender.com/` and confirm:

- Edition 01 reads `Dual Mirror`;
- the suite says `1 ACTIVE · 9 COMING SOON`;
- both perspective buttons work;
- the ink view shows Chinese source evidence and ink-firework dissolve;
- the drip view shows English source evidence and paint-rain dissolve;
- Edition 02–10 remain unopenable placeholders.

