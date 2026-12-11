# 雾 · A Live Painting of the Air

《雾》是一件由全国实时 PM2.5 数据驱动的生成式数字绘画。作品把空气监测数据转译为雾的颜色、明度、浓度、生长速度与蔓延方向，而不是呈现为地图或图表。

画面为 16:9 宽银幕构图。远处是缓慢流动的低频色雾，中景是监测点生成的柔和颜料晕团，近景叠加纸纹、颗粒与极轻的色差。PM2.5 越清洁，画面越接近冷灰蓝、青瓷和乳白；污染升高时，色彩逐渐转向灰紫、赭黄、铁锈与烟褐。

## 启动

需要 Node.js 20 或更高版本，不需要安装任何第三方依赖。

```bash
node server/index.js
```

打开：

```text
http://127.0.0.1:4173
```

也可以使用：

```bash
PORT=8080 HOST=0.0.0.0 node server/index.js
```

## 公网版本

作品部署在 GitHub Pages：

```text
https://kleinehamburg.github.io/fog-live-painting/
```

GitHub Actions 每 10 分钟抓取并提交一份新的实时空气快照，随后自动发布到 GitHub Pages。即使抓取暂时失败，也会保留最后一次成功数据。

源码仓库：

```text
https://github.com/kleinehamburg/fog-live-painting
```

## 数据来源

默认使用中国环境监测总站「全国城市空气质量实时发布」公开接口：

- 全国城市与 AQI：`CityData/GetAllCityRealTimeAQIModels`
- 城市监测点和 PM2.5：`CityData/GetAQIDataPublishLive`

服务端选取覆盖中国主要区域的 48 个代表性城市，每个城市取一个有代表性的监测点，汇合为约 48 个空间站点。全国城市接口当前提供 338 个城市的覆盖背景。

服务端每 10 分钟刷新一次，单次请求超时为 8 秒。数据刷新期间浏览器可以继续展示上一次成功画面。

### 深圳开放数据增强

你提供的深圳接口在平台文档中标注为无条件开放，但实际请求仍要求 `appKey`。配置后会在全国数据之外额外合并深圳监测点：

```bash
SZ_APP_KEY=你的密钥 node server/index.js
```

未配置 `SZ_APP_KEY` 时，作品完全使用 CNEMC 全国数据。

## 数据到绘画的映射

| 数据 | 视觉映射 |
| --- | --- |
| PM2.5 中位数 | 调色板、雾的浑浊程度与整体明度 |
| PM2.5 与 24 小时差值 | 颜料注入速度、呼吸幅度与生长速度 |
| 点位空间离散度 | 色彩分裂、局部晕团数量与层次反差 |
| 监测点浓度差异 | 雾的流向、扩散重心和暖色偏移 |
| 观测时间与低频噪声 | 缓慢流动、拖曳、颗粒漂移和微光变化 |

数据第一次到达时会直接校准画面，后续更新采用约 24 秒的平滑过渡。

## 状态与降级

HUD 右下角会显示：

- `LIVE`：CNEMC 实时数据
- `STALE`：刷新失败，正在展示最后一次成功数据
- `DEMO`：没有历史数据，使用明确标注的合成演示数据
- `OFFLINE`：本地数据服务不可达，画面保留当前状态

如果浏览器不支持 WebGL2，作品会自动切换到 Canvas 2D 雾景，而不会出现空白页面。

## 交互

- 移动鼠标：产生局部气流，扰动雾层
- 点击或触摸：释放一次短暂的呼吸扩散
- `H`：隐藏或显示 HUD 与标题
- `F`：进入或退出全屏
- 鼠标静止 4 秒后，界面自动淡出

## 测试

```bash
node --test
```

测试覆盖 PM2.5 数值解析、聚合、缓存与 stale 降级、demo 数据契约、HTTP 路由、静态文件安全和路径穿越防护。

## 项目结构

```text
server/
  index.js             HTTP 服务与运行时数据源组合
  cnemc-source.js      CNEMC 全国城市与监测点抓取
  shenzhen-source.js   可选深圳 appKey 数据适配
  air-data.js          解析、聚合与代表性站点选择
  air-service.js       10 分钟缓存与 live/stale/demo 降级
  static-server.js     安全的静态文件服务
public/
  main.js              页面编排、数据平滑与交互
  fog-renderer.js      WebGL2 双缓冲反馈引擎
  station-field.js     站点数据到 GPU 纹理的编码
  shaders/             生成迷雾、颜料、纸纹与最终色调映射
  fallback-painter.js  Canvas 2D 降级画面
```

## 说明

《雾》是一件艺术表达作品，不是空气质量监测、健康建议或科学分析工具。公共数据接口可能调整字段或访问策略；如果接口发生变化，服务会显示 `STALE` 或 `DEMO`，而不是静默伪造实时状态。

---

## 第二个作品：《声迹》 / VOICE TRACE

《声迹》是一件公网多人共同创作的声音绘画。参与者通过声音让彩色线条在 16:9 白色画布上生长；同一时刻只有一位创作者，所有历史轨迹持续累积，下一位从上一笔终点继续。

公网作品：https://voice-trace-orkt.onrender.com

源码、运行方式、Render 公网部署步骤见 [voice-trace/README.md](./voice-trace/README.md)。正式 Render 服务从 `voice-trace-render` 部署分支构建。
