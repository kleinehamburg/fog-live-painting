# 《声迹》公网共同声音绘画 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 `voice-trace/` 中实现一件可本地运行、可部署公网的共享声音绘画作品，支持全球观众实时观看、单人轮流创作、60 秒限制、24 小时设备冷却、SQLite 持久化与声音特征到线条的连续映射。

**Architecture:** Node 24 内置 HTTP 服务作为唯一权威状态源，使用 SSE 广播实时笔迹、SQLite 保存房间与画布。浏览器本地分析麦克风并只上传归一化声音特征；服务端完成轨迹、方向、颜色、粗细、反弹和计时计算，所有观众同步同一幅画。

**Tech Stack:** Node.js 24、原生 `http`/`crypto`/`node:sqlite`、HTML/CSS/ES Modules、Canvas 2D、Web Audio API、`node:test`

**Spec:** `docs/superpowers/specs/2026-12-11-voice-line-design.md`

## Global Constraints

- 逻辑画布固定为 1920 × 1080，显示比例为 16:9。
- 同一时刻只有一位创作者，60 秒创作时间以服务器时间为准。
- 同一匿名设备在滚动 24 小时内最多参与一次。
- 同一 IP 哈希在滚动 24 小时内最多参与三次。
- 原始音频、姓名、账号、邮箱和原始 IP 不得上传、保存或记录。
- 运行时不得引入第三方依赖；数据库使用 Node 24 内置 `node:sqlite`。
- 生产环境必须配置 `IP_HASH_SECRET`；只有 `TRUST_PROXY=1` 时才信任代理 IP 头。
- 开发模式 `DEV_MODE=1` 仅用于本地测试，生产环境不得启用。
- SQLite 中每个确认轨迹点必须先持久化再广播。
- SSE 断线时客户端必须重新获取快照并按事件序号去重。
- 公网部署必须使用持久化磁盘；GitHub Pages 不是有效部署目标。

## Review Focus

- 麦克风被拒绝、权限尚未授予或 AudioContext 挂起时，页面必须保持可观看并能重新尝试参与，而不是卡在加载状态。
- 创作者的静音是合法状态；只有心跳中断超过 10 秒才能释放画笔，不能因为无声音而误判掉线。
- 两个用户几乎同时加入时，只能产生一个活动会话；其余用户必须排队，绝不能同时提交轨迹。
- 服务在活动会话中重启后，保存的轨迹与剩余时间必须恢复，客户端可凭 `sessionStorage` 中的令牌继续创作。
- 线条在角点、超宽屏、窄屏和高像素密度设备上不得越出白色画布，也不得因缩放产生断裂或重复历史。

---

## File Structure

```text
voice-trace/
  package.json                  Node 项目元数据与测试命令
  .gitignore                    SQLite 与本地数据忽略规则
  .env.example                  公网部署所需环境变量示例
  Dockerfile                    可部署公网的 Node 24 容器
  README.md                     本地运行、参与流程、公网部署说明
  server/
    index.js                    运行时入口与定时 tick
    http-app.js                 HTTP 路由、请求校验、SSE 接入
    static-server.js            安全的静态文件服务
    security.js                 Cookie 签名、IP 提取、Origin 检查、哈希
    eligibility.js              24 小时设备与 IP 限制
    sqlite-store.js             SQLite schema、查询与持久化
    room-service.js             单房间、队列、会话、计时与轨迹写入
    trace-engine.js             声音特征到线条与反弹
    sse-hub.js                  SSE 连接管理和广播
  public/
    index.html                  作品页面语义结构
    styles.css                  16:9 展台、白纸画布和状态 UI
    app.js                      页面编排与参与流程
    room-client.js              API 与 SSE 客户端
    drawing-view.js             Canvas 2D 历史与实时绘制
    audio-analyzer.js           麦克风采集与声音特征
    simulator.js                开发模式模拟声音
  test/
    static-server.test.js       静态路径与安全测试
    trace-engine.test.js        映射与反弹测试
    sqlite-store.test.js        持久化测试
    security-eligibility.test.js Cookie 与冷却测试
    room-service.test.js        排队、计时、心跳与恢复测试
    http-app.test.js            API、SSE、同源与参数测试
    drawing-data.test.js        历史点规范化与分段测试
    audio-analyzer.test.js      合成音频特征测试
    acceptance.test.js          完整房间流程验收测试
```

---

### Task 1: 项目骨架与安全静态页面

**Files:**
- Create: `voice-trace/package.json`
- Create: `voice-trace/.gitignore`
- Create: `voice-trace/server/static-server.js`
- Create: `voice-trace/server/http-app.js`
- Create: `voice-trace/server/index.js`
- Create: `voice-trace/public/index.html`
- Create: `voice-trace/public/styles.css`
- Create: `voice-trace/public/app.js`
- Test: `voice-trace/test/static-server.test.js`

**Interfaces:**
- Produces: `resolveStaticPath(rootDir, publicDir, pathname): string|null`
- Produces: `serveStatic(req, res, {rootDir, publicDir, log}): Promise<void>`
- Produces: `createHttpServer({rootDir, room, store, log}): http.Server`，Task 6 在此函数上增加 API。

- [ ] **Step 1: Write the failing static server tests**

```js
// voice-trace/test/static-server.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { resolveStaticPath } from '../server/static-server.js';

test('resolves index.html for the root route', () => {
  const result = resolveStaticPath('/tmp/app', 'public', '/');
  assert.equal(result, path.join('/tmp/app', 'public', 'index.html'));
});

test('resolves a normal nested asset', () => {
  const result = resolveStaticPath('/tmp/app', 'public', '/styles.css');
  assert.equal(result, path.join('/tmp/app', 'public', 'styles.css'));
});

test('rejects traversal and malformed paths', () => {
  assert.equal(resolveStaticPath('/tmp/app', 'public', '/../secret'), null);
  assert.equal(resolveStaticPath('/tmp/app', 'public', '/%2e%2e/secret'), null);
  assert.equal(resolveStaticPath('/tmp/app', 'public', '/%00bad'), null);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd voice-trace && node --test test/static-server.test.js`  
Expected: FAIL because `server/static-server.js` does not exist.

- [ ] **Step 3: Create the project and static server**

```json
// voice-trace/package.json
{
  "name": "voice-trace",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "description": "A shared voice-drawn public artwork.",
  "scripts": {
    "start": "node server/index.js",
    "test": "node --test"
  },
  "engines": {
    "node": ">=24"
  }
}
```

```gitignore
# voice-trace/.gitignore
data/
*.sqlite
*.sqlite-shm
*.sqlite-wal
.DS_Store
```

```js
// voice-trace/server/static-server.js
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';

const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp']
]);

export function resolveStaticPath(rootDir, publicDir, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes('\0') || decoded.split(/[\\/]/).includes('..')) return null;
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const staticRoot = path.resolve(rootDir, publicDir);
  const candidate = path.resolve(staticRoot, relative);
  if (candidate !== staticRoot && !candidate.startsWith(`${staticRoot}${path.sep}`)) return null;
  return candidate;
}

export async function serveStatic(req, res, {
  rootDir = process.cwd(),
  publicDir = 'public',
  log = () => {}
} = {}) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end('Method Not Allowed');
    return;
  }
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const filePath = resolveStaticPath(rootDir, publicDir, pathname);
  if (!filePath) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw Object.assign(new Error('Not a file'), { code: 'ENOENT' });
    res.writeHead(200, {
      'Content-Type': MIME_TYPES.get(path.extname(filePath).toLowerCase()) || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-cache'
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(filePath).pipe(res);
  } catch (error) {
    if (error?.code !== 'ENOENT') log(`Static file error: ${error?.message || error}`);
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
}
```

Create `server/http-app.js` with a minimal server that returns health JSON and delegates everything else to `serveStatic`:

```js
// voice-trace/server/http-app.js
import http from 'node:http';
import { serveStatic } from './static-server.js';

export function createHttpServer({ rootDir = process.cwd(), room = null, store = null, log = () => {} } = {}) {
  return http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/api/health') {
      const body = JSON.stringify({ ok: true });
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
      res.end(body);
      return;
    }
    await serveStatic(req, res, { rootDir, publicDir: 'public', log });
  });
}
```

Create `server/index.js` with a basic runtime:

```js
// voice-trace/server/index.js
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHttpServer } from './http-app.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
createHttpServer({ rootDir: projectRoot }).listen(port, host, () => {
  console.log(`Voice Trace: http://${host}:${port}`);
});
```

Create a usable first page:

```html
<!-- voice-trace/public/index.html -->
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#f4f1ea">
  <title>声迹 · VOICE TRACE</title>
  <link rel="stylesheet" href="./styles.css">
</head>
<body>
  <main class="stage">
    <canvas id="drawing" aria-label="由所有参与者声音共同绘制的共享画布"></canvas>
    <div class="paper-grain" aria-hidden="true"></div>
    <header class="identity">
      <h1>声迹</h1>
      <p>VOICE TRACE · A SHARED SOUND DRAWING</p>
    </header>
    <aside class="room-ui" aria-live="polite">
      <p id="status">连接作品…</p>
      <button id="join" type="button" disabled>参与创作</button>
    </aside>
  </main>
  <noscript>请启用 JavaScript 以参与《声迹》。</noscript>
  <script type="module" src="./app.js"></script>
</body>
</html>
```

```css
/* voice-trace/public/styles.css */
:root {
  color-scheme: light;
  --ink: #171714;
  --muted: rgba(23, 23, 20, 0.46);
  --paper: #f5f2eb;
  --line: rgba(23, 23, 20, 0.18);
  --sans: "Helvetica Neue", "PingFang SC", "Noto Sans CJK SC", sans-serif;
}
* { box-sizing: border-box; }
html, body { width: 100%; height: 100%; margin: 0; overflow: hidden; background: #1a1a18; }
body { display: grid; place-items: center; font-family: var(--sans); color: var(--ink); user-select: none; }
.stage {
  position: relative;
  width: min(100vw, 177.7778vh);
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: var(--paper);
  box-shadow: 0 0 90px rgba(0, 0, 0, 0.38);
}
#drawing { position: absolute; inset: 0; width: 100%; height: 100%; }
.paper-grain {
  position: absolute; inset: 0; pointer-events: none; opacity: 0.24; mix-blend-mode: multiply;
  background-image:
    radial-gradient(circle at 25% 30%, rgba(0,0,0,.17) 0 .45px, transparent .8px),
    radial-gradient(circle at 70% 65%, rgba(0,0,0,.12) 0 .45px, transparent .9px);
  background-size: 5px 5px, 7px 7px;
}
.identity { position: absolute; left: 4.2vw; top: 3.6vw; pointer-events: none; }
.identity h1 { margin: 0; font-size: clamp(28px, 4.2vw, 72px); font-weight: 300; letter-spacing: .12em; }
.identity p { margin: .7em 0 0 .2em; font-size: clamp(7px, .62vw, 11px); letter-spacing: .24em; color: var(--muted); }
.room-ui { position: absolute; right: 4.2vw; bottom: 3.8vw; width: min(28vw, 360px); text-align: right; }
#status { min-height: 1.4em; margin: 0 0 12px; font-size: clamp(10px, .82vw, 14px); letter-spacing: .08em; color: var(--muted); }
#join {
  appearance: none; border: 1px solid var(--line); border-radius: 999px; padding: .9em 1.35em;
  background: rgba(255,255,255,.42); color: var(--ink); font: inherit; font-size: clamp(9px, .72vw, 12px);
  letter-spacing: .16em; cursor: pointer;
}
#join:hover:not(:disabled) { background: rgba(255,255,255,.82); }
#join:disabled { opacity: .35; cursor: default; }
```

```js
// voice-trace/public/app.js
const canvas = document.querySelector('#drawing');
const context = canvas.getContext('2d');
function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  context.setTransform(canvas.width / 1920, 0, 0, canvas.height / 1080, 0, 0);
  context.clearRect(0, 0, 1920, 1080);
}
new ResizeObserver(resize).observe(canvas);
resize();
document.querySelector('#status').textContent = '画布已就绪';
```

- [ ] **Step 4: Run tests and smoke-test the page**

Run: `cd voice-trace && node --test test/static-server.test.js`  
Expected: PASS all 3 tests.

Run: `cd voice-trace && node server/index.js`  
Open `http://127.0.0.1:4173` and verify a 16:9 warm-white canvas, title and disabled participation button render without console errors.

- [ ] **Step 5: Commit**

```bash
git add voice-trace/package.json voice-trace/.gitignore voice-trace/server voice-trace/public voice-trace/test/static-server.test.js
git commit -m "feat: scaffold voice trace static artwork"
```

---

### Task 2: 声音特征到线条的轨迹引擎

**Files:**
- Create: `voice-trace/server/trace-engine.js`
- Test: `voice-trace/test/trace-engine.test.js`

**Interfaces:**
- Produces: `CANVAS = {width: 1920, height: 1080, margin: 24}`
- Produces: `createTraceState({x=960, y=540, angle=-Math.PI/2}): TraceState`
- Produces: `advanceTrace(state, feature): {state: TraceState, point: Point|null}`
- `feature: {level, pitch, centroid, flux, voiced}`
- `Point: {x, y, width, hue, lightness, saturation, alpha}`

- [ ] **Step 1: Write the failing trace engine tests**

```js
// voice-trace/test/trace-engine.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { CANVAS, advanceTrace, createTraceState } from '../server/trace-engine.js';

const loudLow = { level: 0.95, pitch: 0.08, centroid: 0.2, flux: 0.02, voiced: true };
const quietHigh = { level: 0.12, pitch: 0.96, centroid: 0.82, flux: 0.02, voiced: true };

test('silence pauses without changing the point', () => {
  const state = createTraceState();
  const result = advanceTrace(state, { level: 0, pitch: 0, centroid: 0, flux: 0, voiced: false });
  assert.equal(result.point, null);
  assert.deepEqual(result.state, state);
});

test('low pitch produces a thicker line than high pitch', () => {
  const low = advanceTrace(createTraceState(), loudLow);
  const high = advanceTrace(createTraceState(), quietHigh);
  assert.ok(low.point.width > high.point.width);
});

test('louder sound produces a darker line', () => {
  const low = advanceTrace(createTraceState(), loudLow);
  const high = advanceTrace(createTraceState(), quietHigh);
  assert.ok(low.point.lightness < high.point.lightness);
});

test('spectral change turns the direction', () => {
  const first = advanceTrace(createTraceState(), { ...loudLow, pitch: 0.4, flux: 0 });
  const straight = advanceTrace(first.state, { ...loudLow, pitch: 0.4, flux: 0 });
  const turned = advanceTrace(first.state, { ...loudLow, pitch: 0.9, flux: 0.95 });
  const straightDelta = Math.abs(straight.state.angle - first.state.angle);
  const turnedDelta = Math.abs(turned.state.angle - first.state.angle);
  assert.ok(turnedDelta > straightDelta);
});

test('points reflect at every boundary and remain inside the margins', () => {
  const cases = [
    { x: 30, y: 540, angle: Math.PI, valid: (p) => p.x >= CANVAS.margin },
    { x: 1890, y: 540, angle: 0, valid: (p) => p.x <= CANVAS.width - CANVAS.margin },
    { x: 960, y: 30, angle: -Math.PI / 2, valid: (p) => p.y >= CANVAS.margin },
    { x: 960, y: 1050, angle: Math.PI / 2, valid: (p) => p.y <= CANVAS.height - CANVAS.margin },
    { x: 30, y: 30, angle: -Math.PI * 0.75, valid: (p) => p.x >= 24 && p.y >= 24 }
  ];
  for (const item of cases) {
    const result = advanceTrace(createTraceState(item), loudLow);
    assert.ok(result.point, 'expected a confirmed point');
    assert.ok(item.valid(result.point), `point escaped: ${JSON.stringify(result.point)}`);
  }
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd voice-trace && node --test test/trace-engine.test.js`  
Expected: FAIL because `server/trace-engine.js` does not exist.

- [ ] **Step 3: Implement the trace engine**

```js
// voice-trace/server/trace-engine.js
export const CANVAS = Object.freeze({ width: 1920, height: 1080, margin: 24 });
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const clamp01 = (value) => Number.isFinite(value) ? clamp(value, 0, 1) : 0;

function smoothHue(previous, target) {
  const delta = ((target - previous + 540) % 360) - 180;
  return (previous + delta * 0.22 + 360) % 360;
}

export function createTraceState({ x = CANVAS.width / 2, y = CANVAS.height / 2, angle = -Math.PI / 2 } = {}) {
  return { x, y, angle, lastPitch: null, hue: 220, width: 9 };
}

export function advanceTrace(previous, feature) {
  const level = clamp01(feature.level);
  const pitch = clamp01(feature.pitch);
  const centroid = clamp01(feature.centroid);
  const flux = clamp01(feature.flux);
  if (!feature.voiced || level < 0.035) return { state: previous, point: null };

  const priorPitch = previous.lastPitch ?? pitch;
  const turn = clamp((pitch - priorPitch) * 1.1 + flux * 0.75, -0.35, 0.35);
  const angle = previous.angle + turn;
  const step = 3 + 18 * level;
  let vx = Math.cos(angle);
  let vy = Math.sin(angle);
  let x = previous.x + vx * step;
  let y = previous.y + vy * step;
  const right = CANVAS.width - CANVAS.margin;
  const bottom = CANVAS.height - CANVAS.margin;

  if (x < CANVAS.margin) { x = CANVAS.margin; vx = Math.abs(vx); }
  if (x > right) { x = right; vx = -Math.abs(vx); }
  if (y < CANVAS.margin) { y = CANVAS.margin; vy = Math.abs(vy); }
  if (y > bottom) { y = bottom; vy = -Math.abs(vy); }

  const reflectedAngle = Math.atan2(vy, vx);
  const targetHue = (190 + 140 * centroid + 30 * pitch) % 360;
  const hue = smoothHue(previous.hue, targetHue);
  const targetWidth = 14 - 11 * pitch;
  const width = previous.width * 0.78 + targetWidth * 0.22;
  const state = { x, y, angle: reflectedAngle, lastPitch: pitch, hue, width };
  const point = {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    width: Number(width.toFixed(2)),
    hue: Number(hue.toFixed(2)),
    lightness: Number((68 - 32 * level).toFixed(2)),
    saturation: Number((42 + 36 * level).toFixed(2)),
    alpha: Number((0.45 + 0.5 * level).toFixed(3))
  };
  return { state, point };
}
```

- [ ] **Step 4: Run the trace tests**

Run: `cd voice-trace && node --test test/trace-engine.test.js`  
Expected: PASS all 5 tests.

- [ ] **Step 5: Commit**

```bash
git add voice-trace/server/trace-engine.js voice-trace/test/trace-engine.test.js
git commit -m "feat: map voice features to reflected trace geometry"
```

---

### Task 3: SQLite 持久化存储

**Files:**
- Create: `voice-trace/server/sqlite-store.js`
- Test: `voice-trace/test/sqlite-store.test.js`

**Interfaces:**
- Produces: `createStore({databasePath}): Store`
- Store methods: `addParticipant`, `latestDeviceParticipant`, `countIpJoinsSince`, `createSession`, `latestDeviceSession`, `activeSession`, `queuedSessions`, `startSession`, `touchSession`, `finishSession`, `appendPoint`, `allPoints`, `lastPoint`, `healthCheck`, `close`.

- [ ] **Step 1: Write the failing SQLite store tests**

```js
// voice-trace/test/sqlite-store.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createStore } from '../server/sqlite-store.js';

test('persists participants, sessions and points across reopen', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const databasePath = path.join(dir, 'room.sqlite');
  let store = createStore({ databasePath });
  const participant = store.addParticipant({ deviceHash: 'dev', ipHash: 'ip', joinedAt: 1000, cooldownUntil: 2000 });
  const session = store.createSession({ participantId: participant.id, joinedAt: 1000 });
  store.startSession({ sessionId: session.id, tokenHash: 'hash', startedAt: 1100, endsAt: 61100, heartbeatAt: 1100 });
  store.appendPoint({ sessionId: session.id, seq: 0, point: { x: 900, y: 500, width: 8, hue: 210, lightness: 40, saturation: 70, alpha: 0.8 }, createdAt: 1200 });
  store.close();

  store = createStore({ databasePath });
  assert.equal(store.latestDeviceParticipant('dev', 5000).cooldownUntil, 2000);
  assert.equal(store.activeSession().tokenHash, 'hash');
  assert.deepEqual(store.lastPoint(), {
    sessionId: session.id, seq: 0, x: 900, y: 500, width: 8, hue: 210, lightness: 40, saturation: 70, alpha: 0.8
  });
  store.close();
  await rm(dir, { recursive: true, force: true });
});

test('counts IP participation inside a rolling window only', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  store.addParticipant({ deviceHash: 'a', ipHash: 'same', joinedAt: 100, cooldownUntil: 200 });
  store.addParticipant({ deviceHash: 'b', ipHash: 'same', joinedAt: 200, cooldownUntil: 300 });
  assert.equal(store.countIpJoinsSince('same', 150), 1);
  assert.equal(store.countIpJoinsSince('same', 50), 2);
  store.close();
  await rm(dir, { recursive: true, force: true });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd voice-trace && node --test test/sqlite-store.test.js`  
Expected: FAIL because `server/sqlite-store.js` does not exist.

- [ ] **Step 3: Implement the store and schema**

```js
// voice-trace/server/sqlite-store.js
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS participants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  joined_at INTEGER NOT NULL,
  cooldown_until INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  participant_id INTEGER NOT NULL REFERENCES participants(id),
  token_hash TEXT,
  status TEXT NOT NULL CHECK(status IN ('queued','active','finished')),
  joined_at INTEGER NOT NULL,
  started_at INTEGER,
  ends_at INTEGER,
  heartbeat_at INTEGER,
  finished_at INTEGER
);
CREATE TABLE IF NOT EXISTS points (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL REFERENCES sessions(id),
  seq INTEGER NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL,
  width REAL NOT NULL,
  hue REAL NOT NULL,
  lightness REAL NOT NULL,
  saturation REAL NOT NULL,
  alpha REAL NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(session_id, seq)
);
CREATE INDEX IF NOT EXISTS idx_participants_device ON participants(device_hash, joined_at);
CREATE INDEX IF NOT EXISTS idx_participants_ip ON participants(ip_hash, joined_at);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status, joined_at);
`;

export function createStore({ databasePath }) {
  mkdirSync(path.dirname(databasePath), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec(SCHEMA);
  const findParticipant = db.prepare('SELECT * FROM participants WHERE id = ?');
  return {
    addParticipant({ deviceHash, ipHash, joinedAt, cooldownUntil }) {
      const result = db.prepare('INSERT INTO participants (device_hash, ip_hash, joined_at, cooldown_until) VALUES (?, ?, ?, ?)')
        .run(deviceHash, ipHash, joinedAt, cooldownUntil);
      return findParticipant.get(Number(result.lastInsertRowid));
    },
    latestDeviceParticipant(deviceHash, since = 0) {
      return db.prepare('SELECT * FROM participants WHERE device_hash = ? AND joined_at >= ? ORDER BY joined_at DESC, id DESC LIMIT 1').get(deviceHash, since) || null;
    },
    countIpJoinsSince(ipHash, since) {
      return db.prepare('SELECT COUNT(*) AS count FROM participants WHERE ip_hash = ? AND joined_at >= ?').get(ipHash, since).count;
    },
    createSession({ participantId, joinedAt }) {
      const result = db.prepare('INSERT INTO sessions (participant_id, status, joined_at) VALUES (?, ?, ?)').run(participantId, 'queued', joinedAt);
      return db.prepare('SELECT * FROM sessions WHERE id = ?').get(Number(result.lastInsertRowid));
    },
    latestDeviceSession(deviceHash) {
      return db.prepare(`SELECT sessions.* FROM sessions JOIN participants ON participants.id = sessions.participant_id
        WHERE participants.device_hash = ? ORDER BY sessions.joined_at DESC, sessions.id DESC LIMIT 1`).get(deviceHash) || null;
    },
    activeSession() {
      return db.prepare("SELECT * FROM sessions WHERE status = 'active' ORDER BY id DESC LIMIT 1").get() || null;
    },
    queuedSessions() {
      return db.prepare("SELECT * FROM sessions WHERE status = 'queued' ORDER BY joined_at, id").all();
    },
    startSession({ sessionId, tokenHash, startedAt, endsAt, heartbeatAt }) {
      db.prepare("UPDATE sessions SET status = 'active', token_hash = ?, started_at = ?, ends_at = ?, heartbeat_at = ?, finished_at = NULL WHERE id = ?")
        .run(tokenHash, startedAt, endsAt, heartbeatAt, sessionId);
      return db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId);
    },
    touchSession(sessionId, heartbeatAt) {
      db.prepare('UPDATE sessions SET heartbeat_at = ? WHERE id = ?').run(heartbeatAt, sessionId);
    },
    finishSession(sessionId, finishedAt) {
      db.prepare("UPDATE sessions SET status = 'finished', finished_at = ? WHERE id = ?").run(finishedAt, sessionId);
    },
    appendPoint({ sessionId, seq, point, createdAt }) {
      db.prepare(`INSERT INTO points
        (session_id, seq, x, y, width, hue, lightness, saturation, alpha, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(session_id, seq) DO NOTHING`)
        .run(sessionId, seq, point.x, point.y, point.width, point.hue, point.lightness, point.saturation, point.alpha, createdAt);
    },
    allPoints() {
      return db.prepare('SELECT session_id AS sessionId, seq, x, y, width, hue, lightness, saturation, alpha, created_at AS createdAt FROM points ORDER BY id').all();
    },
    lastPoint() {
      return db.prepare('SELECT session_id AS sessionId, seq, x, y, width, hue, lightness, saturation, alpha FROM points ORDER BY id DESC LIMIT 1').get() || null;
    },
    healthCheck() {
      return db.prepare('SELECT 1 AS ok').get().ok === 1;
    },
    close() { db.close(); }
  };
}
```

- [ ] **Step 4: Run the store tests**

Run: `cd voice-trace && node --test test/sqlite-store.test.js`  
Expected: PASS both tests.

- [ ] **Step 5: Commit**

```bash
git add voice-trace/server/sqlite-store.js voice-trace/test/sqlite-store.test.js
git commit -m "feat: persist room state in sqlite"
```

---

### Task 4: 设备 Cookie、IP 哈希与资格限制

**Files:**
- Create: `voice-trace/server/security.js`
- Create: `voice-trace/server/eligibility.js`
- Test: `voice-trace/test/security-eligibility.test.js`

**Interfaces:**
- Produces: `signValue(value, secret): string`
- Produces: `verifySignedValue(signed, secret): string|null`
- Produces: `hashValue(value, secret): string`
- Produces: `requestIp(req, {trustProxy}): string`
- Produces: `isSameOrigin(req): boolean`
- Produces: `createEligibility({store, cooldownMs=86400000, maxIpHits=3}): {check({deviceHash, ipHash, now}): Eligibility}`
- `Eligibility: {eligible: true} | {eligible: false, reason: 'device-cooldown'|'ip-limit', retryAt: number}`

- [ ] **Step 1: Write the failing security and eligibility tests**

```js
// voice-trace/test/security-eligibility.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createStore } from '../server/sqlite-store.js';
import { createEligibility } from '../server/eligibility.js';
import { hashValue, requestIp, signValue, verifySignedValue } from '../server/security.js';

test('signed device values reject tampering', () => {
  const signed = signValue('device-a', 'secret');
  assert.equal(verifySignedValue(signed, 'secret'), 'device-a');
  assert.equal(verifySignedValue(`${signed}x`, 'secret'), null);
  assert.equal(verifySignedValue(signed, 'other'), null);
});

test('hashing the same value with different secrets differs', () => {
  assert.notEqual(hashValue('1.2.3.4', 'a'), hashValue('1.2.3.4', 'b'));
});

test('blocks a device for 24 hours and allows after expiry', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  store.addParticipant({ deviceHash: 'device', ipHash: 'ip', joinedAt: 1000, cooldownUntil: 1000 + 86400000 });
  const eligibility = createEligibility({ store });
  assert.deepEqual(eligibility.check({ deviceHash: 'device', ipHash: 'new-ip', now: 2000 }), {
    eligible: false, reason: 'device-cooldown', retryAt: 1000 + 86400000
  });
  assert.equal(eligibility.check({ deviceHash: 'device', ipHash: 'new-ip', now: 1000 + 86400000 }).eligible, true);
  store.close();
  await rm(dir, { recursive: true, force: true });
});

test('uses forwarded IP only when proxy trust is enabled', async () => {
  const req = { headers: { 'x-forwarded-for': '203.0.113.8, 10.0.0.2' }, socket: { remoteAddress: '10.0.0.2' } };
  assert.equal(requestIp(req, { trustProxy: true }), '203.0.113.8');
  assert.equal(requestIp(req, { trustProxy: false }), '10.0.0.2');
});

test('limits an IP hash to three participants in 24 hours', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  for (let index = 0; index < 3; index += 1) {
    store.addParticipant({ deviceHash: `d${index}`, ipHash: 'shared', joinedAt: 1000 + index, cooldownUntil: 90000000 });
  }
  const eligibility = createEligibility({ store });
  const result = eligibility.check({ deviceHash: 'd4', ipHash: 'shared', now: 3000 });
  assert.equal(result.eligible, false);
  assert.equal(result.reason, 'ip-limit');
  store.close();
  await rm(dir, { recursive: true, force: true });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd voice-trace && node --test test/security-eligibility.test.js`  
Expected: FAIL because both server modules do not exist.

- [ ] **Step 3: Implement security and eligibility**

```js
// voice-trace/server/security.js
import { createHmac, timingSafeEqual } from 'node:crypto';

export function signValue(value, secret) {
  const signature = createHmac('sha256', secret).update(value).digest('base64url');
  return `${value}.${signature}`;
}

export function verifySignedValue(signed, secret) {
  if (typeof signed !== 'string') return null;
  const split = signed.lastIndexOf('.');
  if (split <= 0) return null;
  const value = signed.slice(0, split);
  const expected = signValue(value, secret);
  const actualBuffer = Buffer.from(signed);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length) return null;
  return timingSafeEqual(actualBuffer, expectedBuffer) ? value : null;
}

export function hashValue(value, secret) {
  return createHmac('sha256', secret).update(value).digest('hex');
}

export function requestIp(req, { trustProxy = false } = {}) {
  if (trustProxy) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    return originUrl.host === req.headers.host;
  } catch {
    return false;
  }
}
```

```js
// voice-trace/server/eligibility.js
const DAY_MS = 24 * 60 * 60 * 1000;

export function createEligibility({ store, cooldownMs = DAY_MS, maxIpHits = 3 }) {
  return {
    check({ deviceHash, ipHash, now }) {
      const since = now - cooldownMs;
      const device = store.latestDeviceParticipant(deviceHash, since);
      if (device) {
        return { eligible: false, reason: 'device-cooldown', retryAt: device.cooldown_until };
      }
      if (store.countIpJoinsSince(ipHash, since) >= maxIpHits) {
        return { eligible: false, reason: 'ip-limit', retryAt: now + cooldownMs };
      }
      return { eligible: true };
    }
  };
}
```

- [ ] **Step 4: Run the tests**

Run: `cd voice-trace && node --test test/security-eligibility.test.js`  
Expected: PASS all 5 tests.

- [ ] **Step 5: Commit**

```bash
git add voice-trace/server/security.js voice-trace/server/eligibility.js voice-trace/test/security-eligibility.test.js
git commit -m "feat: enforce signed device and ip participation limits"
```

---

### Task 5: 单房间队列、创作权和轨迹写入

**Files:**
- Create: `voice-trace/server/room-service.js`
- Test: `voice-trace/test/room-service.test.js`

**Interfaces:**
- Produces: `createRoomService({store, eligibility, onEvent, now, tokenFactory, activeMs, reconnectMs, cooldownMs}): RoomService`
- RoomService methods: `snapshot`, `viewerState`, `join`, `submitFeatures`, `heartbeat`, `finish`, `tick`.
- `snapshot(): {serverTime, canvas, room, points, lastPoint}`
- `join({deviceId, ipHash}): {viewer}`；当用户立即获得画笔时，`viewer.sessionToken` 存在。

- [ ] **Step 1: Write the failing room service tests**

```js
// voice-trace/test/room-service.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createStore } from '../server/sqlite-store.js';
import { createEligibility } from '../server/eligibility.js';
import { createRoomService } from '../server/room-service.js';

function makeClock(start = 1000) {
  let value = start;
  return { now: () => value, advance: (ms) => { value += ms; }, set: (ms) => { value = ms; } };
}

test('one active brush, then queued participant starts after 60 seconds', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  const clock = makeClock();
  let tokenIndex = 0;
  const room = createRoomService({
    store,
    eligibility: createEligibility({ store }),
    now: clock.now,
    tokenFactory: () => `token-${++tokenIndex}`
  });
  const a = room.join({ deviceId: 'a', ipHash: 'ip-a' });
  const b = room.join({ deviceId: 'b', ipHash: 'ip-b' });
  assert.equal(a.viewer.status, 'active');
  assert.equal(a.viewer.sessionToken, 'token-1');
  assert.equal(b.viewer.status, 'queued');
  assert.equal(b.viewer.position, 1);
  assert.equal(room.snapshot().room.active.sessionId, a.viewer.sessionId);

  clock.advance(60000);
  room.tick();
  const bState = room.viewerState('b');
  assert.equal(bState.status, 'active');
  assert.equal(bState.sessionToken, 'token-2');
  assert.equal(room.snapshot().room.active.sessionId, b.viewer.sessionId);
  store.close();
  await rm(dir, { recursive: true, force: true });
});

test('two near-simultaneous joins create one active and one queued session', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  const room = createRoomService({
    store,
    eligibility: createEligibility({ store }),
    now: () => 1000,
    tokenFactory: () => 'single-token'
  });
  const results = await Promise.all([
    Promise.resolve(room.join({ deviceId: 'first', ipHash: 'ip-a' })),
    Promise.resolve(room.join({ deviceId: 'second', ipHash: 'ip-b' }))
  ]);
  assert.deepEqual(results.map((result) => result.viewer.status).sort(), ['active', 'queued']);
  store.close();
  await rm(dir, { recursive: true, force: true });
});

test('only the active token can append persisted points', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  const clock = makeClock();
  const room = createRoomService({
    store,
    eligibility: createEligibility({ store }),
    now: clock.now,
    tokenFactory: () => 'active-token'
  });
  const joined = room.join({ deviceId: 'a', ipHash: 'ip' });
  assert.throws(() => room.submitFeatures('wrong', [{ level: 1, pitch: .5, centroid: .5, flux: .1, voiced: true }]), /not active/);
  const accepted = room.submitFeatures(joined.viewer.sessionToken, [{ level: .8, pitch: .3, centroid: .5, flux: .1, voiced: true }]);
  assert.equal(accepted.length, 1);
  assert.equal(store.allPoints().length, 1);
  store.close();
  await rm(dir, { recursive: true, force: true });
});

test('heartbeat timeout releases the brush while silence does not', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  const clock = makeClock();
  let tokenIndex = 0;
  const room = createRoomService({ store, eligibility: createEligibility({ store }), now: clock.now, tokenFactory: () => `t${++tokenIndex}` });
  const a = room.join({ deviceId: 'a', ipHash: 'a' });
  room.join({ deviceId: 'b', ipHash: 'b' });
  clock.advance(9000);
  room.tick();
  assert.equal(room.viewerState('a').status, 'active');
  clock.advance(1500);
  room.tick();
  assert.equal(room.viewerState('a').status, 'finished');
  assert.equal(room.viewerState('b').status, 'active');
  assert.ok(a.viewer.sessionToken);
  store.close();
  await rm(dir, { recursive: true, force: true });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd voice-trace && node --test test/room-service.test.js`  
Expected: FAIL because `server/room-service.js` does not exist.

- [ ] **Step 3: Implement the room service**

```js
// voice-trace/server/room-service.js
import { createHash, randomBytes } from 'node:crypto';
import { CANVAS, advanceTrace, createTraceState } from './trace-engine.js';

const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const publicSession = (session) => session ? {
  sessionId: session.id,
  startedAt: session.started_at,
  endsAt: session.ends_at,
  status: session.status
} : null;

export function createRoomService({
  store,
  eligibility,
  onEvent = () => {},
  now = Date.now,
  tokenFactory = () => randomBytes(24).toString('base64url'),
  activeMs = 60000,
  reconnectMs = 10000,
  cooldownMs = 86400000
}) {
  let activeToken = null;
  let sequenceBySession = new Map();
  let traceState = null;

  function ensureActive() {
    let active = store.activeSession();
    if (!active) {
      const next = store.queuedSessions()[0];
      if (!next) return null;
      const token = tokenFactory();
      active = store.startSession({
        sessionId: next.id,
        tokenHash: hashToken(token),
        startedAt: now(),
        endsAt: now() + activeMs,
        heartbeatAt: now()
      });
      activeToken = token;
      sequenceBySession.set(active.id, 0);
      const last = store.lastPoint();
      traceState = createTraceState(last ? { x: last.x, y: last.y } : {});
      onEvent('room', roomState());
    } else if (activeToken && active.token_hash !== hashToken(activeToken)) {
      activeToken = null;
    }
    if (!sequenceBySession.has(active.id)) {
      const nextSeq = store.allPoints().filter((point) => point.sessionId === active.id).length;
      sequenceBySession.set(active.id, nextSeq);
    }
    return active;
  }

  function finishActive(reason) {
    const active = store.activeSession();
    if (!active) return;
    store.finishSession(active.id, now());
    activeToken = null;
    onEvent('session', { sessionId: active.id, status: 'finished', reason });
    onEvent('room', roomState());
    ensureActive();
  }

  function roomState() {
    const active = store.activeSession();
    const queued = store.queuedSessions();
    return {
      active: publicSession(active),
      queueLength: queued.length,
      queue: queued.map((session, index) => ({ sessionId: session.id, position: index + 1 }))
    };
  }

  function snapshot() {
    ensureActive();
    return {
      serverTime: now(),
      canvas: { width: CANVAS.width, height: CANVAS.height },
      room: roomState(),
      points: store.allPoints(),
      lastPoint: store.lastPoint()
    };
  }

  function viewerState(deviceId) {
    const deviceHash = hashToken(deviceId);
    const participant = store.latestDeviceParticipant(deviceHash, 0);
    const pending = store.latestDeviceSession(deviceHash);
    if (!pending) return { status: 'eligible' };
    if (pending.status === 'finished' && (!participant || now() >= participant.cooldown_until)) {
      return { status: 'eligible' };
    }
    const queued = store.queuedSessions();
    if (pending.status === 'active') {
      const token = activeToken && store.activeSession()?.id === pending.id ? activeToken : null;
      return { status: 'active', sessionId: pending.id, sessionToken: token, endsAt: pending.ends_at };
    }
    if (pending.status === 'queued') {
      const position = queued.findIndex((item) => item.id === pending.id) + 1;
      return { status: 'queued', sessionId: pending.id, position };
    }
    return { status: 'cooldown', retryAt: participant?.cooldown_until || now() + cooldownMs };
  }

  function join({ deviceId, ipHash }) {
    const existing = viewerState(deviceId);
    if (existing.status === 'active' || existing.status === 'queued') return { viewer: existing };
    const deviceHash = hashToken(deviceId);
    const check = eligibility.check({ deviceHash, ipHash, now: now() });
    if (!check.eligible) return { viewer: { status: 'cooldown', reason: check.reason, retryAt: check.retryAt } };
    const participant = store.addParticipant({
      deviceHash,
      ipHash,
      joinedAt: now(),
      cooldownUntil: now() + cooldownMs
    });
    store.createSession({ participantId: participant.id, joinedAt: now() });
    ensureActive();
    onEvent('room', roomState());
    return { viewer: viewerState(deviceId) };
  }

  function submitFeatures(token, features) {
    const active = ensureActive();
    if (!active || active.token_hash !== hashToken(token)) throw Object.assign(new Error('session is not active'), { code: 'NOT_ACTIVE' });
    if (now() >= active.ends_at) {
      finishActive('timeout');
      throw Object.assign(new Error('session is not active'), { code: 'NOT_ACTIVE' });
    }
    const confirmed = [];
    let seq = sequenceBySession.get(active.id) || 0;
    for (const feature of features) {
      const result = advanceTrace(traceState, feature);
      if (!result.point) continue;
      traceState = result.state;
      const point = { ...result.point, sessionId: active.id, seq: seq++, createdAt: now() };
      store.appendPoint({ sessionId: active.id, seq: point.seq, point, createdAt: point.createdAt });
      confirmed.push(point);
      onEvent('point', point);
    }
    sequenceBySession.set(active.id, seq);
    store.touchSession(active.id, now());
    return confirmed;
  }

  function heartbeat(token) {
    const active = ensureActive();
    if (!active || active.token_hash !== hashToken(token)) throw Object.assign(new Error('session is not active'), { code: 'NOT_ACTIVE' });
    store.touchSession(active.id, now());
  }

  function finish(token) {
    const active = ensureActive();
    if (!active || active.token_hash !== hashToken(token)) throw Object.assign(new Error('session is not active'), { code: 'NOT_ACTIVE' });
    finishActive('finished');
  }

  function tick() {
    const active = store.activeSession();
    if (!active) { ensureActive(); return; }
    if (now() >= active.ends_at) finishActive('timeout');
    else if (now() - active.heartbeat_at > reconnectMs) finishActive('disconnected');
  }

  ensureActive();
  return { snapshot, viewerState, join, submitFeatures, heartbeat, finish, tick };
}
```

- [ ] **Step 4: Run the room service tests**

Run: `cd voice-trace && node --test test/room-service.test.js`  
Expected: PASS all 4 tests.

- [ ] **Step 5: Commit**

```bash
git add voice-trace/server/room-service.js voice-trace/test/room-service.test.js
git commit -m "feat: add authoritative shared drawing room"
```

---

### Task 6: SSE 同步与完整 HTTP API

**Files:**
- Create: `voice-trace/server/sse-hub.js`
- Modify: `voice-trace/server/http-app.js`
- Modify: `voice-trace/server/index.js`
- Test: `voice-trace/test/http-app.test.js`

**Interfaces:**
- Produces: `createSseHub({heartbeatMs=15000}): {add(req, res, {snapshot}), broadcast(event, payload, id), close()}`
- Produces: request bodies `{deviceId, ipHash}`? No: browser never sends `ipHash`; server derives it.
- `POST /api/join` body: `{}`；服务端从签名 Cookie 取得或生成设备 ID。
- `POST /api/features` body: `{token, features: Feature[]}`
- `POST /api/heartbeat` body: `{token}`
- `POST /api/finish` body: `{token}`

- [ ] **Step 1: Write the failing HTTP API tests**

```js
// voice-trace/test/http-app.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createStore } from '../server/sqlite-store.js';
import { createEligibility } from '../server/eligibility.js';
import { createRoomService } from '../server/room-service.js';
import { createHttpServer } from '../server/http-app.js';

async function startApp() {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const store = createStore({ databasePath: path.join(dir, 'room.sqlite') });
  const room = createRoomService({ store, eligibility: createEligibility({ store }), now: () => 1000, tokenFactory: () => 'token' });
  const server = createHttpServer({
    rootDir: path.resolve('.'), room, store,
    cookieSecret: 'test-secret', ipHashSecret: 'ip-secret', log: () => {}
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, store, dir, base: `http://127.0.0.1:${port}` };
}

test('join sets a signed device cookie and returns active viewer state', async () => {
  const app = await startApp();
  const response = await fetch(`${app.base}/api/join`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: app.base }, body: '{}'
  });
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /voice_trace_device=/);
  assert.match(cookie, /HttpOnly/);
  const body = await response.json();
  assert.equal(body.viewer.status, 'active');
  app.server.close();
  app.store.close();
  await rm(app.dir, { recursive: true, force: true });
});

test('features require the active token and valid feature shape', async () => {
  const app = await startApp();
  let response = await fetch(`${app.base}/api/join`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: app.base }, body: '{}'
  });
  const { viewer } = await response.json();
  response = await fetch(`${app.base}/api/features`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: app.base },
    body: JSON.stringify({ token: viewer.sessionToken, features: [{ level: 1.5, pitch: -1, centroid: 2, flux: 0.1, voiced: true }] })
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.accepted, 1);
  app.server.close();
  app.store.close();
  await rm(app.dir, { recursive: true, force: true });
});

test('health reports a writable database', async () => {
  const app = await startApp();
  const response = await fetch(`${app.base}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  app.server.close();
  app.store.close();
  await rm(app.dir, { recursive: true, force: true });
});

test('rejects cross-origin writes and oversized feature batches', async () => {
  const app = await startApp();
  let response = await fetch(`${app.base}/api/join`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: '{}'
  });
  assert.equal(response.status, 403);
  response = await fetch(`${app.base}/api/features`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: app.base },
    body: JSON.stringify({ token: 'bad', features: Array.from({ length: 6 }, () => ({ level: .5 })) })
  });
  assert.equal(response.status, 400);
  app.server.close();
  app.store.close();
  await rm(app.dir, { recursive: true, force: true });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd voice-trace && node --test test/http-app.test.js`  
Expected: FAIL because the API routes and SSE hub do not exist.

- [ ] **Step 3: Implement SSE hub**

```js
// voice-trace/server/sse-hub.js
export function createSseHub({ heartbeatMs = 15000 } = {}) {
  const clients = new Map();
  let eventId = 0;
  const timer = setInterval(() => {
    for (const res of clients.values()) res.write(': ping\n\n');
  }, heartbeatMs);
  timer.unref?.();

  function send(res, event, payload, id = ++eventId) {
    res.write(`id: ${id}\nevent: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  }

  return {
    add(req, res, { snapshot = null } = {}) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no'
      });
      res.write(': connected\n\n');
      clients.set(res, req);
      if (snapshot) send(res, 'snapshot', snapshot);
      req.on('close', () => clients.delete(res));
    },
    broadcast(event, payload, id = ++eventId) {
      for (const res of clients.keys()) send(res, event, payload, id);
    },
    close() {
      clearInterval(timer);
      for (const res of clients.keys()) res.end();
      clients.clear();
    }
  };
}
```

- [ ] **Step 4: Replace `http-app.js` with the complete API**

The server must:

```js
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()'
};
```

Implement these exact route behaviors:

```js
// Structure to use inside createHttpServer
if (method === 'GET' && pathname === '/api/health') {
  try {
    return sendJson(res, store.healthCheck() ? 200 : 503, { ok: store.healthCheck() });
  } catch {
    return sendJson(res, 503, { ok: false });
  }
}
if (method === 'GET' && pathname === '/api/state') {
  return sendJson(res, 200, { ...room.snapshot(), devMode, viewer: room.viewerState(deviceId) });
}
if (method === 'GET' && pathname === '/api/events') {
  hub.add(req, res, { snapshot: { ...room.snapshot(), viewer: room.viewerState(deviceId) } });
  return;
}
if (method === 'POST' && pathname === '/api/join') {
  assertSameOrigin(req);
  const result = room.join({ deviceId, ipHash: hashValue(requestIp(req, { trustProxy }), ipHashSecret) });
  setDeviceCookieIfNew(res, deviceId);
  return sendJson(res, 200, result);
}
if (method === 'POST' && pathname === '/api/features') {
  assertSameOrigin(req);
  const body = await readJson(req, 32768);
  validateToken(body.token);
  validateFeatures(body.features);
  const points = room.submitFeatures(body.token, body.features);
  return sendJson(res, 200, { accepted: points.length });
}
if (method === 'POST' && pathname === '/api/heartbeat') {
  assertSameOrigin(req);
  const body = await readJson(req, 4096);
  validateToken(body.token);
  room.heartbeat(body.token);
  return sendJson(res, 200, { ok: true });
}
if (method === 'POST' && pathname === '/api/finish') {
  assertSameOrigin(req);
  const body = await readJson(req, 4096);
  validateToken(body.token);
  room.finish(body.token);
  return sendJson(res, 200, { ok: true });
}
```

`createHttpServer` options must include:

```js
{
  rootDir,
  room,
  store,
  cookieSecret,
  ipHashSecret,
  trustProxy = false,
  devMode = false,
  hub = null,
  log = () => {}
}
```

Cookie behavior:

```js
const COOKIE_NAME = 'voice_trace_device';
function parseCookies(header) {
  return Object.fromEntries(header.split(';').flatMap((part) => {
    const index = part.indexOf('=');
    if (index < 0) return [];
    return [[part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())]];
  }));
}
function getDeviceId(req) {
  if (devMode) {
    const devHeader = req.headers['x-voice-trace-dev-device'];
    const devQuery = new URL(req.url, 'http://localhost').searchParams.get('devDeviceId');
    const devId = typeof devHeader === 'string' ? devHeader : devQuery;
    if (typeof devId === 'string' && /^[a-zA-Z0-9-]{8,80}$/.test(devId)) {
      return { deviceId: devId, isNew: true };
    }
  }
  const cookies = parseCookies(req.headers.cookie || '');
  const existing = verifySignedValue(cookies[COOKIE_NAME], cookieSecret);
  if (existing) return { deviceId: existing, isNew: false };
  return { deviceId: randomUUID(), isNew: true };
}
function setDeviceCookie(res, deviceId) {
  res.setHeader('Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(signValue(deviceId, cookieSecret))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);
}
```

Validation exact limits:

```js
const FEATURE_KEYS = ['level', 'pitch', 'centroid', 'flux', 'voiced'];
function validateFeatures(features) {
  if (!Array.isArray(features) || features.length < 1 || features.length > 5) {
    throw Object.assign(new Error('features must contain 1 to 5 items'), { status: 400 });
  }
  for (const feature of features) {
    for (const key of FEATURE_KEYS.slice(0, 4)) {
      if (!Number.isFinite(feature?.[key])) throw Object.assign(new Error(`invalid ${key}`), { status: 400 });
    }
    if (typeof feature.voiced !== 'boolean') throw Object.assign(new Error('invalid voiced'), { status: 400 });
  }
}
```

`readJson` must:

```js
let size = 0;
const chunks = [];
for await (const chunk of req) {
  size += chunk.length;
  if (size > limit) throw Object.assign(new Error('body too large'), { status: 413 });
  chunks.push(chunk);
}
try { return JSON.parse(Buffer.concat(chunks)); }
catch { throw Object.assign(new Error('invalid json'), { status: 400 }); }
```

Errors map `error.status || (error.code === 'NOT_ACTIVE' ? 409 : 500)` and never expose stack traces.

- [ ] **Step 5: Wire runtime services in `server/index.js`**

Use these runtime defaults:

```js
const dataDir = process.env.DATA_DIR || path.join(projectRoot, 'data');
const databasePath = path.join(dataDir, 'voice-trace.sqlite');
const cookieSecret = process.env.COOKIE_SECRET || process.env.IP_HASH_SECRET;
const ipHashSecret = process.env.IP_HASH_SECRET;
if (!ipHashSecret) throw new Error('IP_HASH_SECRET is required');
const hub = createSseHub();
const store = createStore({ databasePath });
const room = createRoomService({
  store,
  eligibility: createEligibility({ store }),
  onEvent: (event, payload) => hub.broadcast(event, payload)
});
const server = createHttpServer({
  rootDir: projectRoot,
  room,
  store,
  hub,
  cookieSecret,
  ipHashSecret,
  trustProxy: process.env.TRUST_PROXY === '1',
  devMode: process.env.DEV_MODE === '1'
});
const timer = setInterval(() => room.tick(), 250);
server.on('close', () => { clearInterval(timer); hub.close(); store.close(); });
```

`createHttpServer` must use the injected `hub` when provided; otherwise it creates its own hub for tests. Log startup address and database path without IP or user data.

- [ ] **Step 6: Run API and existing tests**

Run: `cd voice-trace && node --test test/http-app.test.js test/room-service.test.js test/sqlite-store.test.js`  
Expected: PASS all tests.

- [ ] **Step 7: Commit**

```bash
git add voice-trace/server/http-app.js voice-trace/server/sse-hub.js voice-trace/server/index.js voice-trace/test/http-app.test.js
git commit -m "feat: expose shared room over http and sse"
```

---

### Task 7: 浏览器画布同步与共享轨迹渲染

**Files:**
- Create: `voice-trace/public/drawing-view.js`
- Create: `voice-trace/public/room-client.js`
- Modify: `voice-trace/public/app.js`
- Modify: `voice-trace/public/index.html`
- Modify: `voice-trace/public/styles.css`
- Test: `voice-trace/test/drawing-data.test.js`

**Interfaces:**
- Produces: `orderPoints(points): Point[]`，按 `sessionId` 和 `seq` 排序并去重。
- Produces: `createDrawingView(canvas): {setPoints(points), addPoint(point), setTip(tip), clear()}`
- Produces: `createRoomClient({onState, onPoint, onRoom, onError}): {start, refresh, join, sendFeatures, heartbeat, finish, close}`

- [ ] **Step 1: Write the failing drawing data test**

```js
// voice-trace/test/drawing-data.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { orderPoints } from '../public/drawing-view.js';

test('orders history by session and sequence and removes duplicates', () => {
  const points = [
    { sessionId: 2, seq: 0, x: 20 },
    { sessionId: 1, seq: 1, x: 10 },
    { sessionId: 1, seq: 0, x: 0 },
    { sessionId: 1, seq: 1, x: 10 }
  ];
  assert.deepEqual(orderPoints(points).map((point) => `${point.sessionId}:${point.seq}`), ['1:0', '1:1', '2:0']);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd voice-trace && node --test test/drawing-data.test.js`  
Expected: FAIL because `public/drawing-view.js` does not exist.

- [ ] **Step 3: Implement the drawing view and room client**

`drawing-view.js` must:

```js
export function orderPoints(points) {
  const seen = new Set();
  return [...points]
    .sort((a, b) => a.sessionId - b.sessionId || a.seq - b.seq)
    .filter((point) => {
      const key = `${point.sessionId}:${point.seq}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function createDrawingView(canvas) {
  const context = canvas.getContext('2d');
  let history = [];
  let previous = null;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    context.setTransform(canvas.width / 1920, 0, 0, canvas.height / 1080, 0, 0);
    redraw();
  }

  function segment(from, to) {
    if (!from) return;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.lineWidth = (from.width + to.width) / 2;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = `hsla(${to.hue} ${to.saturation}% ${to.lightness}% / ${to.alpha})`;
    context.stroke();
  }

  function redraw() {
    context.clearRect(0, 0, 1920, 1080);
    let last = null;
    for (const point of history) {
      segment(last, point);
      last = point;
    }
    previous = last;
  }

  function setPoints(points) {
    history = orderPoints(points);
    redraw();
  }

  function addPoint(point) {
    if (previous && previous.sessionId === point.sessionId && point.seq <= previous.seq) return;
    segment(previous, point);
    history.push(point);
    previous = point;
  }

  function setTip(tip) {
    if (!tip) return;
    redraw();
    const gradient = context.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, 22);
    gradient.addColorStop(0, 'rgba(30,30,26,.5)');
    gradient.addColorStop(1, 'rgba(30,30,26,0)');
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(tip.x, tip.y, 22, 0, Math.PI * 2);
    context.fill();
  }

  window.addEventListener('resize', resize);
  new ResizeObserver(resize).observe(canvas);
  resize();
  return { setPoints, addPoint, setTip, clear() { history = []; previous = null; redraw(); } };
}
```

`room-client.js` must:

```js
export function createRoomClient({ onState, onPoint, onRoom, onError }) {
  let events = null;
  let lastEventId = 0;

  async function request(path, options = {}) {
    const devId = sessionStorage.getItem('voice_trace_dev_device');
    const response = await fetch(path, {
      credentials: 'same-origin',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(devId ? { 'X-Voice-Trace-Dev-Device': devId } : {}),
        ...(options.headers || {})
      }
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw Object.assign(new Error(body.error || `HTTP ${response.status}`), { status: response.status });
    }
    return response.json();
  }

  async function refresh() {
    const state = await request('/api/state');
    onState(state);
    return state;
  }

  function connect() {
    events?.close();
    const devId = sessionStorage.getItem('voice_trace_dev_device');
    const suffix = devId ? `?devDeviceId=${encodeURIComponent(devId)}` : '';
    events = new EventSource(`/api/events${suffix}`);
    events.addEventListener('snapshot', (event) => onState(JSON.parse(event.data)));
    events.addEventListener('point', (event) => onPoint(JSON.parse(event.data)));
    events.addEventListener('room', (event) => onRoom(JSON.parse(event.data)));
    events.onerror = () => onError(new Error('实时连接中断，正在重连'));
    events.onopen = () => refresh().catch(onError);
  }

  return {
    start() { connect(); return refresh(); },
    refresh,
    async join() {
      const result = await request('/api/join', { method: 'POST', body: '{}' });
      const state = await refresh();
      return { ...result, state };
    },
    sendFeatures(token, features) { return request('/api/features', { method: 'POST', body: JSON.stringify({ token, features }) }); },
    heartbeat(token) { return request('/api/heartbeat', { method: 'POST', body: JSON.stringify({ token }) }); },
    finish(token) { return request('/api/finish', { method: 'POST', body: JSON.stringify({ token }) }); },
    close() { events?.close(); }
  };
}
```

- [ ] **Step 4: Wire view and state presentation in `app.js`**

`app.js` must:

- Create `DrawingView` and `RoomClient`.
- On initial state call `view.setPoints(state.points)` and `view.setTip(state.lastPoint)`.
- Render status text for `eligible`, `queued`, `active`, `cooldown`.
- Enable join only when `viewer.status === 'eligible'`.
- On each `point` event call `view.addPoint(point)` and `view.setTip(point)`.
- On `room` event refresh viewer state.
- Format cooldown using `Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })`.
- Show `第 N 位等待` for queue and `剩余 60 秒` for active.

- [ ] **Step 5: Run tests and browser sync check**

Run: `cd voice-trace && node --test test/drawing-data.test.js test/http-app.test.js`  
Expected: PASS.

Run two browser tabs against `node server/index.js`; use two devices or dev mode in Task 8 and verify a confirmed point in one tab appears in the other through SSE without reload.

- [ ] **Step 6: Commit**

```bash
git add voice-trace/public voice-trace/test/drawing-data.test.js
git commit -m "feat: render and synchronize shared drawing history"
```

---

### Task 8: 麦克风分析、创作控制和模拟声音

**Files:**
- Create: `voice-trace/public/audio-analyzer.js`
- Create: `voice-trace/public/simulator.js`
- Modify: `voice-trace/public/app.js`
- Modify: `voice-trace/public/index.html`
- Modify: `voice-trace/public/styles.css`
- Test: `voice-trace/test/audio-analyzer.test.js`

**Interfaces:**
- Produces: `analyzeAudioFrame({timeDomain, frequencyDb, sampleRate, previousSpectrum}): {feature, spectrum}`
- Produces: `createAudioAnalyzer({onFeature, onError}): {start(): Promise<void>, stop(): void}`
- Produces: `createSimulator({onFeature}): {start(), stop()}`

- [ ] **Step 1: Write the failing audio analyzer tests**

```js
// voice-trace/test/audio-analyzer.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeAudioFrame } from '../public/audio-analyzer.js';

function sine(frequency, sampleRate, seconds = 0.1, amplitude = 0.5) {
  const length = Math.round(sampleRate * seconds);
  return Float32Array.from({ length }, (_, index) => amplitude * Math.sin(2 * Math.PI * frequency * index / sampleRate));
}

test('silence is not voiced and has near-zero level', () => {
  const sampleRate = 48000;
  const timeDomain = new Float32Array(4096);
  const frequencyDb = new Float32Array(2048).fill(-120);
  const result = analyzeAudioFrame({ timeDomain, frequencyDb, sampleRate, previousSpectrum: null });
  assert.equal(result.feature.voiced, false);
  assert.ok(result.feature.level < 0.02);
});

test('a loud low sine and quieter high sine map to different pitch and level', () => {
  const sampleRate = 48000;
  const low = analyzeAudioFrame({
    timeDomain: sine(180, sampleRate, 0.12, 0.8),
    frequencyDb: new Float32Array(2048).fill(-100),
    sampleRate,
    previousSpectrum: null
  });
  const high = analyzeAudioFrame({
    timeDomain: sine(900, sampleRate, 0.12, 0.15),
    frequencyDb: new Float32Array(2048).fill(-100),
    sampleRate,
    previousSpectrum: null
  });
  assert.equal(low.feature.voiced, true);
  assert.equal(high.feature.voiced, true);
  assert.ok(high.feature.pitch > low.feature.pitch);
  assert.ok(low.feature.level > high.feature.level);
});

test('spectral change produces positive flux', () => {
  const sampleRate = 48000;
  const timeDomain = sine(440, sampleRate);
  const firstDb = new Float32Array(2048).fill(-90);
  const secondDb = new Float32Array(2048).fill(-90);
  secondDb.fill(-30, 20, 60);
  const first = analyzeAudioFrame({ timeDomain, frequencyDb: firstDb, sampleRate, previousSpectrum: null });
  const second = analyzeAudioFrame({ timeDomain, frequencyDb: secondDb, sampleRate, previousSpectrum: first.spectrum });
  assert.ok(second.feature.flux > first.feature.flux);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd voice-trace && node --test test/audio-analyzer.test.js`  
Expected: FAIL because `public/audio-analyzer.js` does not exist.

- [ ] **Step 3: Implement pure feature analysis**

```js
// voice-trace/public/audio-analyzer.js
const clamp01 = (value) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

function autocorrelationPitch(samples, sampleRate) {
  const minLag = Math.floor(sampleRate / 1200);
  const maxLag = Math.floor(sampleRate / 70);
  let bestLag = -1;
  let bestCorrelation = 0;
  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let sum = 0;
    let energyA = 0;
    let energyB = 0;
    for (let index = 0; index < samples.length - lag; index += 4) {
      sum += samples[index] * samples[index + lag];
      energyA += samples[index] ** 2;
      energyB += samples[index + lag] ** 2;
    }
    const correlation = sum / Math.sqrt(energyA * energyB + 1e-9);
    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestLag = lag;
    }
  }
  return bestCorrelation > 0.35 && bestLag > 0 ? sampleRate / bestLag : 0;
}

export function analyzeAudioFrame({ timeDomain, frequencyDb, sampleRate, previousSpectrum }) {
  let sumSquares = 0;
  for (const sample of timeDomain) sumSquares += sample * sample;
  const rms = Math.sqrt(sumSquares / Math.max(1, timeDomain.length));
  const db = 20 * Math.log10(rms + 1e-9);
  const level = clamp01((db + 58) / 52);
  const voiced = level > 0.035;

  const magnitudes = new Float32Array(frequencyDb.length);
  let weighted = 0;
  let total = 0;
  for (let index = 1; index < frequencyDb.length; index += 1) {
    const amplitude = Math.pow(10, frequencyDb[index] / 20);
    magnitudes[index] = amplitude;
    const frequency = index * sampleRate / (frequencyDb.length * 2);
    weighted += frequency * amplitude;
    total += amplitude;
  }
  const centroidHz = total > 0 ? weighted / total : 0;
  const centroid = clamp01(Math.log1p(centroidHz / 80) / Math.log1p(8000 / 80));

  let flux = 0;
  if (previousSpectrum) {
    let positiveChange = 0;
    let denominator = 0;
    for (let index = 1; index < magnitudes.length; index += 1) {
      const change = Math.max(0, magnitudes[index] - previousSpectrum[index]);
      positiveChange += change;
      denominator += magnitudes[index] + previousSpectrum[index];
    }
    flux = clamp01(positiveChange / (denominator + 1e-9) * 2.2);
  }

  const frequency = autocorrelationPitch(timeDomain, sampleRate);
  const pitch = frequency > 0 ? clamp01(Math.log(frequency / 70) / Math.log(1200 / 70)) : 0;
  return {
    feature: { level, pitch, centroid, flux, voiced },
    spectrum: magnitudes
  };
}
```

`createAudioAnalyzer` must request:

```js
stream = await navigator.mediaDevices.getUserMedia({
  audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  video: false
});
```

Use `AnalyserNode` with `fftSize = 4096`, `smoothingTimeConstant = 0.55`. Analyze on `requestAnimationFrame`, but emit at most once per 80ms. On stop, stop tracks and close AudioContext.

- [ ] **Step 4: Implement simulator and participation UI**

`simulator.js` generates a deterministic voice-like sequence:

```js
// voice-trace/public/simulator.js
export function createSimulator({ onFeature, intervalMs = 80 }) {
  let timer = null;
  let frame = 0;
  return {
    start() {
      if (timer) return;
      timer = setInterval(() => {
        frame += 1;
        const level = 0.45 + 0.33 * Math.sin(frame / 22) ** 2;
        const pitch = 0.28 + 0.38 * (0.5 + 0.5 * Math.sin(frame / 37));
        const centroid = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(frame / 53 + 1.2));
        const flux = 0.08 + 0.24 * Math.abs(Math.sin(frame / 17));
        onFeature({ level, pitch, centroid, flux, voiced: true });
      }, intervalMs);
    },
    stop() { clearInterval(timer); timer = null; }
  };
}
```

Participation behavior in `app.js`:

- When `new URLSearchParams(location.search).get('dev') === '1'`, create `voice_trace_dev_device` in `sessionStorage` as `dev-${crypto.randomUUID()}` if absent. `room-client.js` sends it as `X-Voice-Trace-Dev-Device` and as the SSE `devDeviceId` query parameter.
- Clicking join calls `roomClient.join()`.
- If `viewer.status === 'active'`, store `viewer.sessionToken` in `sessionStorage` under `voice_trace_token`, request microphone and call `audioAnalyzer.start()`.
- When restoring after a service restart, if `viewer.sessionToken` is null, read `sessionStorage.getItem('voice_trace_token')`; heartbeat and feature requests must use that saved token.
- Queue remains silent and waits for a room state refresh; when state becomes active, request microphone and start.
- Send features in batches of up to 5 every 80ms, but immediately after each feature to keep visual response fast; keep batches small.
- Start heartbeat every 5 seconds while active.
- Clear `voice_trace_token` from `sessionStorage` when the session ends, fails authentication, or the server reports cooldown.
- Show 60-second countdown from `viewer.endsAt` and server offset from `state.serverTime`.
- On countdown end or server `session` change, stop audio, heartbeat, and simulator.
- On mic error, show a visible retry button and keep the page in watching mode.
- In `DEV_MODE`, show a `模拟声音` toggle and a `结束本次` button; in production, show only `结束本次`.

- [ ] **Step 5: Run tests and perform manual microphone test**

Run: `cd voice-trace && node --test test/audio-analyzer.test.js test/trace-engine.test.js`  
Expected: PASS all tests.

Run: `cd voice-trace && DEV_MODE=1 IP_HASH_SECRET=local-secret node server/index.js`  
Open two tabs with `?dev=1`. Draw with the simulator in one tab, verify the second tab receives a continuous line; switch to real microphone and verify volume, pitch and timbre produce visible changes.

- [ ] **Step 6: Commit**

```bash
git add voice-trace/public voice-trace/test/audio-analyzer.test.js
git commit -m "feat: add microphone analysis and participant controls"
```

---

### Task 9: 视觉打磨、完整验收与公网部署说明

**Files:**
- Create: `voice-trace/.env.example`
- Create: `voice-trace/Dockerfile`
- Create: `voice-trace/README.md`
- Modify: `voice-trace/public/styles.css`
- Modify: `voice-trace/public/index.html`
- Modify: `README.md`
- Test: `voice-trace/test/acceptance.test.js`

**Interfaces:**
- Produces: `GET /api/health` returning `{ok: true}` while the database is writable.
- Produces: Docker runtime command `node server/index.js`, volume `/data`, port `4173`.

- [ ] **Step 1: Write the failing end-to-end acceptance test**

```js
// voice-trace/test/acceptance.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createStore } from '../server/sqlite-store.js';
import { createEligibility } from '../server/eligibility.js';
import { createRoomService } from '../server/room-service.js';

test('two participants create one continuous persisted artwork', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'voice-trace-'));
  const databasePath = path.join(dir, 'room.sqlite');
  let clock = 1000;
  let tokenIndex = 0;
  let store = createStore({ databasePath });
  const makeRoom = () => createRoomService({
    store,
    eligibility: createEligibility({ store }),
    now: () => clock,
    tokenFactory: () => `token-${++tokenIndex}`
  });
  let room = makeRoom();
  const first = room.join({ deviceId: 'first', ipHash: 'ip-1' });
  room.submitFeatures(first.viewer.sessionToken, [
    { level: .8, pitch: .2, centroid: .3, flux: .1, voiced: true },
    { level: .7, pitch: .4, centroid: .5, flux: .2, voiced: true }
  ]);
  const tip = store.lastPoint();
  room.join({ deviceId: 'second', ipHash: 'ip-2' });
  clock += 60000;
  room.tick();

  const second = room.viewerState('second');
  assert.equal(second.status, 'active');
  room.submitFeatures(second.sessionToken, [{ level: .9, pitch: .7, centroid: .8, flux: .4, voiced: true }]);
  assert.ok(Math.abs(store.allPoints()[2].x - tip.x) < 20);
  assert.ok(Math.abs(store.allPoints()[2].y - tip.y) < 20);
  const restoredToken = second.sessionToken;
  store.close();

  store = createStore({ databasePath });
  room = createRoomService({ store, eligibility: createEligibility({ store }), now: () => clock + 1000, tokenFactory: () => 'restored' });
  room.submitFeatures(restoredToken, [{ level: .6, pitch: .5, centroid: .4, flux: .2, voiced: true }]);
  assert.equal(room.snapshot().points.length, 4);
  store.close();
  await rm(dir, { recursive: true, force: true });
});
```

- [ ] **Step 2: Run the acceptance test to verify it fails or exposes continuity bugs**

Run: `cd voice-trace && node --test test/acceptance.test.js`  
Expected: FAIL until the second stroke starts from the persisted last point and the snapshot restores all three points.

- [ ] **Step 3: Add deployment files and participant-facing copy**

`.env.example`:

```dotenv
PORT=4173
HOST=0.0.0.0
DATA_DIR=/data
IP_HASH_SECRET=replace-with-long-random-secret
COOKIE_SECRET=replace-with-another-long-random-secret
TRUST_PROXY=1
DEV_MODE=0
```

`Dockerfile`:

```dockerfile
FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json ./
COPY server ./server
COPY public ./public
RUN mkdir -p /data
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4173 DATA_DIR=/data
EXPOSE 4173
VOLUME ["/data"]
CMD ["node", "server/index.js"]
```

`README.md` for `voice-trace/` must include:

```markdown
# 声迹 / VOICE TRACE

一件由公网参与者声音共同绘制的作品。每位参与者拥有 60 秒创作时间，同一设备每 24 小时最多参与一次。

## 本地运行

需要 Node.js 24。

```bash
DEV_MODE=1 IP_HASH_SECRET=local-secret COOKIE_SECRET=local-cookie node server/index.js
```

打开 `http://127.0.0.1:4173`。开发模式下可添加 `?dev=1` 使用模拟身份和模拟声音。公网麦克风访问要求 HTTPS；`localhost` 是浏览器的安全例外。

## 公网部署

必须挂载持久化磁盘到 `/data`，配置 `IP_HASH_SECRET` 与 `COOKIE_SECRET`，并确保反向代理允许 SSE 长连接。

```bash
docker build -t voice-trace .
docker run --rm -p 4173:4173 -v voice-trace-data:/data \
  -e IP_HASH_SECRET=your-secret -e COOKIE_SECRET=your-cookie-secret voice-trace
```

原始音频不会上传。服务器只保存归一化声音特征产生的轨迹点、匿名设备哈希与 IP 哈希。

## 测试

```bash
node --test
```
```

Update root `README.md` with a short section linking `voice-trace/README.md` and explaining that it is a separate second artwork.

- [ ] **Step 4: Polish visual states and accessibility**

Apply these exact UI requirements:

- `#status` shows `连接作品…`, `第 N 位等待`, `正在创作 · 剩余 N 秒`, `24 小时后可再次参与`, or `麦克风不可用`.
- Join button has `:focus-visible` outline and at least 44 × 44 CSS pixels on touch devices.
- Countdown uses `font-variant-numeric: tabular-nums`.
- UI fades slightly while drawing and returns on pointer movement; do not hide the countdown.
- Reduced motion reduces UI transitions but does not modify the physical drawing behavior.
- On viewport aspect ratios narrower than 4:3, show the 16:9 stage at maximum width and a short rotate-device hint outside the canvas.
- Never overlay the active tip indicator with the status controls.

- [ ] **Step 5: Run the full test suite and manual acceptance**

Run: `cd voice-trace && node --test`  
Expected: PASS every test file.

Run the full checklist:

1. Start with `DEV_MODE=1 IP_HASH_SECRET=local-secret COOKIE_SECRET=local-cookie node server/index.js`.
2. Open `http://127.0.0.1:4173/?dev=1` in two separate browser profiles.
3. Join with profile A; join with profile B and confirm B is queued.
4. Draw with the simulator and confirm both profiles show the same growing line.
5. Confirm the next participant begins within 20 logical pixels of the previous endpoint.
6. Let one session expire without finishing; confirm the brush is released at 60 seconds.
7. Enable real microphone in one profile and confirm silence pauses, loud sound darkens/thickens response, pitch changes thickness, and sound changes turn the line.
8. Resize the browser and confirm the full history remains aligned inside the 16:9 canvas.
9. Restart the server and confirm the artwork, completed sessions and cooldown data remain.
10. Visit `/api/health` and confirm `{ "ok": true }`.

- [ ] **Step 6: Commit**

```bash
git add README.md voice-trace/.env.example voice-trace/Dockerfile voice-trace/README.md voice-trace/public voice-trace/test/acceptance.test.js
git commit -m "feat: complete voice trace public artwork"
```

---

## Execution Notes

- Run tests after every task; do not batch all implementation before the first test run.
- If `node:sqlite` emits an experimental warning, keep it visible in the plan execution log but do not add a third-party SQLite package.
- If SSE reconnect duplicates points, fix ordering and deduplication in `room-client.js`/`drawing-view.js`; do not clear and redraw the entire canvas on every point.
- If real microphone input is unavailable in a browser, use `DEV_MODE=1` only to validate the visual and room flow; never make the simulator a production participation path.
- Public deployment is not complete until the health check passes, a persistent volume is mounted, and the server has been restarted once with artwork still present.
