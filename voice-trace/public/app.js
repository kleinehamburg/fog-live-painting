import { createDrawingView } from './drawing-view.js';
import { createRoomClient } from './room-client.js';
import { createAudioAnalyzer } from './audio-analyzer.js';
import { createSimulator } from './simulator.js';

const joinButton = document.querySelector('#join');
const finishButton = document.querySelector('#finish');
const retryButton = document.querySelector('#retry');
const status = document.querySelector('#status');
const hint = document.querySelector('#hint');
const stage = document.querySelector('#stage');
const meter = document.querySelector('#meter');
const meterFill = document.querySelector('#meter-fill');
const simToggle = document.querySelector('#sim-toggle');
const simulate = document.querySelector('#simulate');

const query = new URLSearchParams(location.search);
if (query.get('dev') === '1' && !sessionStorage.getItem('voice_trace_dev_device')) {
  const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  sessionStorage.setItem('voice_trace_dev_device', `dev-${id}`);
}

const view = createDrawingView(document.querySelector('#drawing'));
const cooldownFormatter = new Intl.DateTimeFormat('zh-CN', {
  dateStyle: 'medium',
  timeStyle: 'short'
});

let latestState = null;
let serverOffset = 0;
let joining = false;
let activeToken = null;
let captureSessionId = null;
let heartbeatTimer = null;
let flushTimer = null;
let pendingFeatures = [];
let sendingFeatures = false;
let micStarting = false;
let audioErrorMessage = '';
let level = 0;

function remainingSeconds() {
  const endsAt = latestState?.viewer?.endsAt || latestState?.room?.active?.endsAt;
  if (!endsAt) return null;
  return Math.max(0, Math.ceil((endsAt - (Date.now() + serverOffset)) / 1000));
}

function renderCooldown(retryAt) {
  if (!retryAt) return '24 小时内不可再次参与';
  return `${cooldownFormatter.format(new Date(retryAt))} 后可再次参与`;
}

function updateMeter() {
  meterFill.style.width = `${Math.round(level * 100)}%`;
}

function clearFeatureQueue() {
  pendingFeatures = [];
  clearTimeout(flushTimer);
  flushTimer = null;
  sendingFeatures = false;
}

function scheduleFlush(delay = 90) {
  if (flushTimer || !activeToken) return;
  flushTimer = setTimeout(flushFeatures, delay);
}

async function flushFeatures() {
  flushTimer = null;
  if (sendingFeatures || !activeToken) return;
  const batch = pendingFeatures.splice(0, 5);
  if (batch.length === 0) return;

  sendingFeatures = true;
  try {
    await roomClient.sendFeatures(activeToken, batch);
  } catch (error) {
    if (error.status === 409) {
      await roomClient.refresh().catch(() => {});
    }
  } finally {
    sendingFeatures = false;
    if (pendingFeatures.length > 0) scheduleFlush();
  }
}

function queueFeature(feature) {
  level = feature.level;
  updateMeter();
  if (!activeToken || !captureSessionId) return;
  if (pendingFeatures.length >= 15) pendingFeatures.shift();
  pendingFeatures.push(feature);
  scheduleFlush();
}

const analyzer = createAudioAnalyzer({
  onFeature: queueFeature,
  onError(error) {
    audioErrorMessage = error.message || '音频分析失败';
    render();
  }
});

const simulator = createSimulator({ onFeature: queueFeature });

function stopHeartbeat() {
  clearInterval(heartbeatTimer);
  heartbeatTimer = null;
}

function startHeartbeat() {
  stopHeartbeat();
  const beat = async () => {
    if (!activeToken) return;
    try {
      await roomClient.heartbeat(activeToken);
    } catch (error) {
      if (error.status === 409) roomClient.refresh().catch(() => {});
    }
  };
  beat();
  heartbeatTimer = setInterval(beat, 5000);
}

function microphoneMessage(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
    return '麦克风权限未开启';
  }
  if (error?.name === 'NotFoundError') return '未找到麦克风';
  if (error?.name === 'NotReadableError') return '麦克风被其他程序占用';
  if (error?.name === 'NotSupportedError') return '浏览器不支持麦克风';
  return '麦克风暂不可用';
}

async function startAudio() {
  if (micStarting || !captureSessionId) return;
  micStarting = true;
  audioErrorMessage = '';
  render();
  try {
    await analyzer.start();
    retryButton.hidden = true;
  } catch (error) {
    if (!simulate.checked) {
      audioErrorMessage = microphoneMessage(error);
      retryButton.hidden = false;
    }
  } finally {
    micStarting = false;
    render();
  }
}

function startCapture() {
  const viewer = latestState?.viewer;
  if (viewer?.status !== 'active') return;

  const token = viewer.sessionToken || sessionStorage.getItem('voice_trace_token');
  if (!token) {
    audioErrorMessage = '未找到创作凭证，请刷新页面';
    render();
    return;
  }

  activeToken = token;
  sessionStorage.setItem('voice_trace_token', token);

  if (captureSessionId === viewer.sessionId) return;
  captureSessionId = viewer.sessionId;
  clearFeatureQueue();
  startHeartbeat();

  if (latestState.devMode && simulate.checked) simulator.start();
  else startAudio();
}

function stopCapture({ clearToken = true } = {}) {
  analyzer.stop();
  simulator.stop();
  stopHeartbeat();
  clearFeatureQueue();
  activeToken = null;
  captureSessionId = null;
  micStarting = false;
  audioErrorMessage = '';
  level = 0;
  updateMeter();
  if (clearToken) sessionStorage.removeItem('voice_trace_token');
}

function render() {
  if (!latestState) return;
  const viewer = latestState.viewer || { status: 'eligible' };
  const active = latestState.room?.active;
  const seconds = remainingSeconds();
  const isActive = viewer.status === 'active';

  joinButton.disabled = viewer.status !== 'eligible' || joining;
  joinButton.hidden = !['eligible', 'cooldown'].includes(viewer.status);
  finishButton.hidden = !isActive;
  retryButton.hidden = !isActive || !audioErrorMessage || simulate.checked || micStarting;
  simToggle.hidden = !latestState.devMode || !isActive;
  meter.hidden = !isActive;
  stage.classList.toggle('is-drawing', isActive);

  if (isActive) {
    if (latestState.devMode && simulate.checked) {
      status.textContent = `模拟创作 · 剩余 ${seconds ?? 60} 秒`;
    } else if (micStarting) {
      status.textContent = '正在请求麦克风…';
    } else if (audioErrorMessage) {
      status.textContent = `剩余 ${seconds ?? 60} 秒 · ${audioErrorMessage}`;
    } else {
      status.textContent = `正在创作 · 剩余 ${seconds ?? 60} 秒`;
    }
    hint.textContent = audioErrorMessage
      ? '允许麦克风后点击“重试麦克风”'
      : '声音留下颜色、轻重与方向；静音会让线条暂停';
  } else if (viewer.status === 'queued') {
    status.textContent = `第 ${viewer.position || 1} 位等待`;
    hint.textContent = active ? '正在观看上一位参与者的声音轨迹' : '轮到你会自动开始';
  } else if (viewer.status === 'cooldown') {
    status.textContent = renderCooldown(viewer.retryAt);
    hint.textContent = '你仍可以观看不断生长的共享画布';
  } else {
    status.textContent = active ? '现在有人正在创作' : '等待你的声音';
    hint.textContent = '对着麦克风说话、唱歌或制造声音';
  }
}

function applyState(state) {
  if (!state) return;
  latestState = { ...latestState, ...state };
  if (Number.isFinite(state.serverTime)) serverOffset = state.serverTime - Date.now();
  if (Array.isArray(state.points)) view.setPoints(state.points);
  if (state.lastPoint) view.setTip(state.lastPoint);

  if (latestState.viewer?.status === 'active') {
    startCapture();
  } else {
    stopCapture();
  }
  render();
}

const roomClient = createRoomClient({
  onState: applyState,
  onPoint(point) {
    view.addPoint(point);
    view.setTip(point);
  },
  onRoom() {
    roomClient.refresh().catch((error) => {
      status.textContent = error.message;
    });
  },
  onError(error) {
    if (!latestState?.viewer?.status?.includes('cooldown')) {
      status.textContent = error.message;
    }
  }
});

joinButton.addEventListener('click', async () => {
  joining = true;
  render();
  try {
    await roomClient.join();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    joining = false;
    render();
  }
});

finishButton.addEventListener('click', async () => {
  const token = activeToken || sessionStorage.getItem('voice_trace_token');
  if (!token) return;
  finishButton.disabled = true;
  try {
    await roomClient.finish(token);
    stopCapture();
    await roomClient.refresh();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    finishButton.disabled = false;
  }
});

retryButton.addEventListener('click', startAudio);

simulate.addEventListener('change', () => {
  if (!captureSessionId) return;
  if (simulate.checked) {
    analyzer.stop();
    micStarting = false;
    audioErrorMessage = '';
    retryButton.hidden = true;
    simulator.start();
  } else {
    simulator.stop();
    startAudio();
  }
  render();
});

setInterval(() => {
  level *= 0.82;
  updateMeter();
}, 80);

setInterval(render, 250);

window.addEventListener('beforeunload', () => {
  analyzer.stop();
  simulator.stop();
  roomClient.close();
});

roomClient.start().catch((error) => {
  status.textContent = error.message;
});
