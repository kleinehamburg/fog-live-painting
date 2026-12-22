const DEFAULT_RETRY_DELAYS = Object.freeze([0, 2500, 4000, 6000, 8000, 10000, 12000]);
const LOCAL_RETRY_DELAYS = Object.freeze([0, 400, 800]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function wakeEdition(edition, { fetchImpl = globalThis.fetch, wait = sleep, delays, timeoutMs = 8000 } = {}) {
  if (!edition || edition.status !== 'active' || !edition.url) {
    return { ok: false, number: edition?.number ?? null, code: 'NOT_ACTIVE' };
  }
  const healthUrl = new URL('/api/health', edition.url).href;
  const hostname = new URL(edition.url).hostname;
  const schedule = delays || (hostname === '127.0.0.1' || hostname === 'localhost' ? LOCAL_RETRY_DELAYS : DEFAULT_RETRY_DELAYS);
  let status = 0;
  let error = '';

  for (const delay of schedule) {
    if (delay > 0) await wait(delay);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(healthUrl, {
        signal: controller.signal,
        headers: { 'user-agent': 'LensCitySuite/1.0' }
      });
      status = response.status;
      if (typeof response.arrayBuffer === 'function') await response.arrayBuffer().catch(() => {});
      if (response.ok) return { ok: true, number: edition.number, status, healthUrl };
      error = `HTTP_${response.status}`;
    } catch (caught) {
      error = caught?.name === 'AbortError' ? 'TIMEOUT' : String(caught?.message || 'FETCH_FAILED');
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, number: edition.number, status, error, healthUrl };
}

export { DEFAULT_RETRY_DELAYS, LOCAL_RETRY_DELAYS };
