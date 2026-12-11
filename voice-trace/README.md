# 声迹 / VOICE TRACE

**公网作品：** https://voice-trace-orkt.onrender.com

一件由公网参与者的声音共同绘制的作品。每位参与者拥有 60 秒创作时间，同一设备每 24 小时最多参与一次。同一时刻只有一支画笔，其他观众实时观看并在队伍中等待。

## 创作规则

- 说话、唱歌、发出声音或制造响声，让线条在 16:9 白色画布上生长。
- 音色影响颜色，音量影响颜色深浅，音高影响线条粗细，声音变化影响方向。
- 线条碰边后反弹，历史轨迹永久保留。
- 下一位参与者从上一笔停止的位置继续。
- 原始音频只在本机分析，不上传、不保存。

## 本地运行

需要 Node.js 24。

```bash
cd voice-trace
DEV_MODE=1 IP_HASH_SECRET=local-secret COOKIE_SECRET=local-cookie node server/index.js
```

打开 `http://127.0.0.1:4173`。开发模式下可添加 `?dev=1` 使用独立模拟身份和模拟声音，适合用多个标签页测试排队与实时同步。

公网麦克风访问要求 HTTPS；`localhost` 是浏览器的安全例外。

## Render 公网部署

正式部署使用 GitHub 的 `voice-trace-render` 分支。该分支根目录的 `render.yaml` 配置为新加坡区、Node 24、1GB 持久化磁盘，并将磁盘挂载到 `/data`。

1. 在 Render 控制台选择 **New → Blueprint**，连接本仓库。
2. 确认 `voice-trace` 服务使用 Starter 或更高实例；持久化磁盘不能使用免费实例。
3. Render 会根据 Blueprint 自动生成 `IP_HASH_SECRET` 与 `COOKIE_SECRET`，不需要手动填写。
4. 首次部署完成后，使用 Render 提供的 `https://...onrender.com` 地址访问。
5. 检查 `https://你的域名/api/health` 返回 `{ "ok": true }`。
6. 首次上线后重启一次服务，确认画布仍然存在，以验证磁盘已正确挂载。

持久化磁盘会让服务重新部署时保留 SQLite 文件；SSE 是普通 HTTP 长连接，Render Node 服务可以直接支持。公网麦克风必须通过 HTTPS 使用。

## 公网部署

作品需要带持久化磁盘的 Node 主机，GitHub Pages 等纯静态托管无法保存共享画布、队列和冷却状态。

必须配置：

- `DATA_DIR`：SQLite 数据库所在目录，生产环境应挂载持久化磁盘。
- `IP_HASH_SECRET`：用于生成不可逆的 IP 哈希。
- `COOKIE_SECRET`：用于签名匿名设备 Cookie；未设置时回退到 `IP_HASH_SECRET`。
- `TRUST_PROXY=1`：仅当服务位于可信反向代理后时设置。
- `DEV_MODE=0`：生产环境必须关闭开发模式。

Docker 示例：

```bash
docker build -t voice-trace .
docker run --rm -p 4173:4173 -v voice-trace-data:/data \
  -e IP_HASH_SECRET=your-secret \
  -e COOKIE_SECRET=your-cookie-secret \
  voice-trace
```

反向代理必须允许 SSE 长连接，并建议把读取超时设置为至少 90 秒。健康检查地址为 `/api/health`。

## 测试

```bash
cd voice-trace
node --test
```

HTTP 集成测试会启动临时本机服务；如果运行环境禁止监听 localhost，需要在允许网络监听的终端中执行。

## 结构

```text
server/
  index.js          服务入口、定时 tick 与持久化接线
  http-app.js       HTTP API、Cookie、参数校验与 SSE
  room-service.js   单画笔、排队、60 秒计时和轨迹写入
  trace-engine.js   声音特征到轨迹、颜色、粗细与反弹
  sqlite-store.js   SQLite schema 与持久化
  security.js       签名 Cookie 与 IP 哈希
  eligibility.js    24 小时设备与 IP 限制
  sse-hub.js        SSE 连接和广播
public/
  app.js            参与、排队与麦克风状态编排
  audio-analyzer.js 本地声音特征提取
  drawing-view.js   Canvas 历史与实时绘制
  room-client.js    API 与 SSE 客户端
  simulator.js      开发模式模拟声音
```
