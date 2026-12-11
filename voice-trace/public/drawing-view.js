export function orderPoints(points) {
  const seen = new Set();
  return [...points]
    .sort((a, b) => Number(a.sessionId) - Number(b.sessionId) || Number(a.seq) - Number(b.seq))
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
  let seen = new Set();
  let previous = null;
  let currentTip = null;

  function scaleContext() {
    context.setTransform(canvas.width / 1920, 0, 0, canvas.height / 1080, 0, 0);
  }

  function drawSegment(from, to) {
    if (!from) return;
    const width = (from.width + to.width) / 2;

    context.save();
    context.globalCompositeOperation = 'multiply';
    context.lineCap = 'round';
    context.lineJoin = 'round';

    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.lineWidth = width + 3;
    context.strokeStyle = `hsla(${to.hue}, ${to.saturation}%, ${to.lightness}%, ${to.alpha * 0.10})`;
    context.stroke();

    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.lineWidth = width;
    context.strokeStyle = `hsla(${to.hue}, ${to.saturation}%, ${to.lightness}%, ${to.alpha})`;
    context.stroke();
    context.restore();
  }

  function drawTip(tip) {
    if (!tip) return;
    context.save();
    context.globalCompositeOperation = 'multiply';
    const gradient = context.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, 24);
    gradient.addColorStop(0, `hsla(${tip.hue}, ${tip.saturation}%, ${tip.lightness}%, .22)`);
    gradient.addColorStop(0.34, `hsla(${tip.hue}, ${tip.saturation}%, ${tip.lightness}%, .08)`);
    gradient.addColorStop(1, `hsla(${tip.hue}, ${tip.saturation}%, ${tip.lightness}%, 0)`);
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(tip.x, tip.y, 24, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function syncDebugState() {
    canvas.dataset.pointCount = String(history.length);
    canvas.dataset.lastSession = String(currentTip?.sessionId ?? '');
    canvas.dataset.lastSeq = String(currentTip?.seq ?? '');
  }

  function redraw() {
    context.clearRect(0, 0, 1920, 1080);
    let last = null;
    for (const point of history) {
      drawSegment(last, point);
      last = point;
    }
    previous = last;
    if (currentTip) drawTip(currentTip);
    syncDebugState();
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    scaleContext();
    redraw();
  }

  function setPoints(points) {
    history = orderPoints(points);
    seen = new Set(history.map((point) => `${point.sessionId}:${point.seq}`));
    currentTip = history.at(-1) || null;
    redraw();
  }

  function addPoint(point) {
    const key = `${point.sessionId}:${point.seq}`;
    if (seen.has(key)) return;
    seen.add(key);
    drawSegment(previous, point);
    history.push(point);
    previous = point;
    currentTip = point;
    drawTip(point);
    syncDebugState();
  }

  function setTip(tip) {
    currentTip = tip;
    if (tip) drawTip(tip);
    syncDebugState();
  }

  new ResizeObserver(resize).observe(canvas);
  resize();

  return {
    setPoints,
    addPoint,
    setTip,
    clear() {
      history = [];
      seen.clear();
      previous = null;
      currentTip = null;
      redraw();
    }
  };
}
