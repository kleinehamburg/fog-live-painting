function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '--';
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date);
}

const MODE_LABELS = {
  live: 'LIVE',
  stale: 'STALE',
  demo: 'DEMO',
  offline: 'OFFLINE',
  connecting: 'CONNECTING'
};

export function createHud(stage) {
  const root = stage.querySelector('#hud');
  const hint = stage.querySelector('#hint');
  const loading = stage.querySelector('#loading');
  const pm = stage.querySelector('#pm-value');
  const aqi = stage.querySelector('#aqi-value');
  const observed = stage.querySelector('#observed-value');
  const coverage = stage.querySelector('#coverage-value');
  const source = stage.querySelector('#source-value');
  const mode = stage.querySelector('#mode-value');
  const note = stage.querySelector('#status-note');
  let idleTimer = null;
  let loadingTimer = null;

  function setMode(value) {
    const normalized = MODE_LABELS[value] ? value : 'connecting';
    stage.dataset.mode = normalized;
    mode.textContent = MODE_LABELS[normalized];
  }

  function setHidden(hidden) {
    stage.classList.toggle('hud-hidden', hidden);
  }

  function showFromActivity() {
    stage.classList.remove('is-idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      stage.classList.add('is-idle');
    }, 4000);
  }

  function update(data) {
    pm.textContent = Number.isFinite(data.meanPm25) ? data.meanPm25.toFixed(1) : '--';
    aqi.textContent = Number.isFinite(data.meanAqi) ? Math.round(data.meanAqi) : '--';
    observed.textContent = formatTime(data.observedAt);
    source.textContent = data.source || 'UNKNOWN';
    coverage.textContent = data.cityCoverage > 0
      ? `${data.cityCoverage} 城 · ${data.stationCount} 站`
      : `${data.stationCount || 0} 个演示点`;
    setMode(data.mode);
    note.textContent = data.warning || '';
    note.hidden = !data.warning;
    loading.classList.add('is-gone');
    loading.setAttribute('aria-hidden', 'true');
    clearTimeout(loadingTimer);
    loadingTimer = setTimeout(() => {
      loading.hidden = true;
    }, 1600);
    showFromActivity();
  }

  function setConnection(status) {
    setMode(status);
    note.textContent = status === 'offline'
      ? '无法连接本地数据服务，画面保留当前状态。'
      : '正在连接全国空气监测数据…';
    note.hidden = false;
  }

  function toggle() {
    setHidden(!stage.classList.contains('hud-hidden'));
    showFromActivity();
  }

  function dispose() {
    clearTimeout(idleTimer);
    clearTimeout(loadingTimer);
  }

  return {
    update,
    setConnection,
    toggle,
    showFromActivity,
    setHidden,
    dispose
  };
}
