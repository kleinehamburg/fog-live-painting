import { createDrawingView } from './drawing-view.js';
import { createRoomClient } from './room-client.js';

const joinButton = document.querySelector('#join');
const finishButton = document.querySelector('#finish');
const retryButton = document.querySelector('#retry');
const status = document.querySelector('#status');
const hint = document.querySelector('#hint');
const stage = document.querySelector('#stage');
const simToggle = document.querySelector('#sim-toggle');
const simulate = document.querySelector('#simulate');

const view = createDrawingView(document.querySelector('#drawing'));
const cooldownFormatter = new Intl.DateTimeFormat('zh-CN', {
  dateStyle: 'medium',
  timeStyle: 'short'
});

let latestState = null;
let serverOffset = 0;
let joining = false;

function renderCooldown(retryAt) {
  if (!retryAt) return '24 小时内不可再次参与';
  return `${cooldownFormatter.format(new Date(retryAt))} 后可再次参与`;
}

function remainingSeconds() {
  const endsAt = latestState?.viewer?.endsAt || latestState?.room?.active?.endsAt;
  if (!endsAt) return null;
  return Math.max(0, Math.ceil((endsAt - (Date.now() + serverOffset)) / 1000));
}

function render() {
  if (!latestState) return;
  const viewer = latestState.viewer || { status: 'eligible' };
  const active = latestState.room?.active;
  const seconds = remainingSeconds();

  joinButton.disabled = viewer.status !== 'eligible' || joining;
  joinButton.hidden = !['eligible', 'cooldown'].includes(viewer.status);
  finishButton.hidden = viewer.status !== 'active';
  simToggle.hidden = !latestState.devMode;
  stage.classList.toggle('is-drawing', viewer.status === 'active');

  if (viewer.status === 'active') {
    status.textContent = `正在创作 · 剩余 ${seconds ?? 60} 秒`;
    hint.textContent = '声音留下颜色、轻重与方向；静音会让线条暂停';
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
  if (Number.isFinite(state.serverTime)) {
    serverOffset = state.serverTime - Date.now();
  }
  if (Array.isArray(state.points)) {
    view.setPoints(state.points);
  }
  if (state.lastPoint) view.setTip(state.lastPoint);
  render();
}

const client = createRoomClient({
  onState: applyState,
  onPoint(point) {
    view.addPoint(point);
    view.setTip(point);
  },
  onRoom() {
    client.refresh().catch((error) => {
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
    await client.join();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    joining = false;
    render();
  }
});

finishButton.addEventListener('click', async () => {
  const token = sessionStorage.getItem('voice_trace_token');
  if (!token) return;
  try {
    await client.finish(token);
    await client.refresh();
  } catch (error) {
    status.textContent = error.message;
  }
});

retryButton.addEventListener('click', () => {
  retryButton.hidden = true;
  status.textContent = '请重新允许麦克风访问';
});

setInterval(render, 250);

client.start().catch((error) => {
  status.textContent = error.message;
});
