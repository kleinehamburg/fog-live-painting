export function createRoomClient({ onState, onPoint, onRoom, onError }) {
  let events = null;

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
      throw Object.assign(new Error(body.error || `HTTP ${response.status}`), {
        status: response.status
      });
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
    events.addEventListener('session', () => refresh().catch(onError));
    events.onerror = () => onError(new Error('实时连接中断，正在重连'));
    events.onopen = () => refresh().catch(onError);
  }

  return {
    async start() {
      await refresh();
      connect();
    },
    refresh,
    async join() {
      const result = await request('/api/join', { method: 'POST', body: '{}' });
      const state = await refresh();
      return { ...result, state };
    },
    sendFeatures(token, features) {
      return request('/api/features', {
        method: 'POST',
        body: JSON.stringify({ token, features })
      });
    },
    heartbeat(token) {
      return request('/api/heartbeat', {
        method: 'POST',
        body: JSON.stringify({ token })
      });
    },
    finish(token) {
      return request('/api/finish', {
        method: 'POST',
        body: JSON.stringify({ token })
      });
    },
    close() {
      events?.close();
    }
  };
}
