async function requestJson(url, options) {
  let response;
  try {
    response = await fetch(url, { ...options, headers: { accept: 'application/json', ...(options?.headers || {}) } });
  } catch (error) {
    throw new Error(`LOCAL_SERVICE_UNAVAILABLE: ${error.message}`);
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`INVALID_RESPONSE_${response.status}`);
  }
  if (!response.ok) throw new Error(payload.code || `REQUEST_FAILED_${response.status}`);
  return payload;
}

export function getWorld() {
  return requestJson('./api/world');
}

export function refreshWorld() {
  return requestJson('./api/refresh', { method: 'POST' });
}

export function getDemo() {
  return requestJson('./api/world?demo=1');
}
