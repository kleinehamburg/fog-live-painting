export function createSimulator({ onFeature, intervalMs = 80 } = {}) {
  let timer = null;
  let frame = 0;

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  function start() {
    if (timer) return;
    timer = setInterval(() => {
      frame += 1;
      const phrase = frame % 260;
      const voiced = phrase < 210;
      const level = voiced ? 0.42 + 0.34 * (0.5 + 0.5 * Math.sin(frame / 19)) : 0;
      const pitch = 0.27 + 0.4 * (0.5 + 0.5 * Math.sin(frame / 37));
      const centroid = 0.22 + 0.63 * (0.5 + 0.5 * Math.sin(frame / 53 + 1.2));
      const flux = voiced ? 0.06 + 0.28 * Math.abs(Math.sin(frame / 17)) : 0;
      onFeature({ level, pitch, centroid, flux, voiced });
    }, intervalMs);
  }

  return { start, stop };
}
