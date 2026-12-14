import { COPY } from './copy.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MIN_SCALE = 1;
const MAX_SCALE = 8;

export function getMapCountryState(iso3, countries) {
  return countries.find((country) => country.iso3 === iso3)?.status ?? 'inert';
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function buildComparisonArc(start, end) {
  const controlX = (start.x + end.x) / 2;
  const controlY = Math.max(12, Math.min(start.y, end.y) - Math.max(60, Math.abs(end.x - start.x) * 0.12));
  return {
    d: `M${start.x.toFixed(2)},${start.y.toFixed(2)} Q${controlX.toFixed(2)},${controlY.toFixed(2)} ${end.x.toFixed(2)},${end.y.toFixed(2)}`,
    label: {
      x: (0.25 * start.x + 0.5 * controlX + 0.25 * end.x).toFixed(2),
      y: (0.25 * start.y + 0.5 * controlY + 0.25 * end.y).toFixed(2)
    }
  };
}

export function clampMapView({ scale, tx, ty }, width = 1920, height = 1080) {
  const nextScale = clamp(scale, MIN_SCALE, MAX_SCALE);
  return {
    scale: nextScale,
    tx: clamp(tx, width - width * nextScale, 0),
    ty: clamp(ty, height - height * nextScale, 0)
  };
}

export function zoomMapView(view, factor, point, width = 1920, height = 1080) {
  const nextScale = clamp(view.scale * factor, MIN_SCALE, MAX_SCALE);
  const ratio = nextScale / view.scale;
  return clampMapView({
    scale: nextScale,
    tx: point.x - (point.x - view.tx) * ratio,
    ty: point.y - (point.y - view.ty) * ratio
  }, width, height);
}

export function panMapView(view, dx, dy, width = 1920, height = 1080) {
  return clampMapView({ scale: view.scale, tx: view.tx + dx, ty: view.ty + dy }, width, height);
}

export function renderWorldMap(svg, { mapPaths, countries, onCountry, onPending }) {
  const byIso = new Map(countries.map((country) => [country.iso3, country]));
  const [viewX, viewY, viewWidth, viewHeight] = mapPaths.viewBox.split(/\s+/).map(Number);
  svg.setAttribute('viewBox', mapPaths.viewBox);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.replaceChildren();

  const content = document.createElementNS(SVG_NS, 'g');
  content.setAttribute('class', 'map-content');
  svg.append(content);

  let view = { scale: 1, tx: 0, ty: 0 };
  let drag = null;
  let suppressClickUntil = 0;
  const renderedCenters = new Map();
  const capitalsByIso = new Map(mapPaths.countries.filter((country) => country.capital).map((country) => [country.iso3, country.capital]));

  const applyView = () => {
    content.setAttribute('transform', `translate(${view.tx} ${view.ty}) scale(${view.scale})`);
  };
  const clientToMap = (clientX, clientY) => {
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  };
  const zoomAt = (point, factor) => {
    view = zoomMapView(view, factor, point, viewWidth, viewHeight);
    applyView();
  };
  const zoomCenter = (factor) => zoomAt({ x: viewWidth / 2, y: viewHeight / 2 }, factor);
  const reset = () => {
    view = { scale: 1, tx: 0, ty: 0 };
    applyView();
  };

  for (const mapCountry of mapPaths.countries) {
    const country = byIso.get(mapCountry.iso3);
    const state = getMapCountryState(mapCountry.iso3, countries);
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', mapCountry.path);
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    path.setAttribute('fill-rule', 'evenodd');
    path.dataset.iso3 = mapCountry.iso3;
    path.setAttribute('class', `country country--${state}${mapCountry.kind === 'institution' ? ' country--institution' : ''}`);
    if (mapCountry.center) renderedCenters.set(mapCountry.iso3, mapCountry.center);
    if (state !== 'inert') {
      path.setAttribute('tabindex', '0');
      path.setAttribute('role', 'button');
      const actionLabel = state === 'active'
        ? COPY.viewDossier
        : country.availability === 'unavailable' ? COPY.archiveUnavailable : COPY.archivePending;
      path.setAttribute('aria-label', `${country.name}: ${actionLabel}`);
      const action = () => {
        if (performance.now() < suppressClickUntil) return;
        if (state === 'active') onCountry(country);
        else onPending(country);
      };
      path.addEventListener('click', action);
      path.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') action();
      });
    }
    const title = document.createElementNS(SVG_NS, 'title');
    title.textContent = country?.name ?? mapCountry.name;
    path.append(title);
    content.append(path);
  }

  const comparisonLayer = document.createElementNS(SVG_NS, 'g');
  comparisonLayer.setAttribute('class', 'comparison-layer');
  comparisonLayer.setAttribute('aria-hidden', 'true');
  content.append(comparisonLayer);

  const clearComparison = () => comparisonLayer.replaceChildren();
  const setComparison = (isoA, isoB) => {
    clearComparison();
    if (!isoA || !isoB || isoA === isoB) return;
    const centerA = renderedCenters.get(isoA);
    const centerB = renderedCenters.get(isoB);
    if (!centerA || !centerB) return;
    const capitalA = capitalsByIso.get(isoA);
    const capitalB = capitalsByIso.get(isoB);
    const start = capitalA ? { x: capitalA.x, y: capitalA.y } : { x: centerA[0], y: centerA[1] };
    const end = capitalB ? { x: capitalB.x, y: capitalB.y } : { x: centerB[0], y: centerB[1] };
    const arc = buildComparisonArc(start, end);

    const thread = document.createElementNS(SVG_NS, 'path');
    thread.setAttribute('d', arc.d);
    thread.setAttribute('class', 'comparison-thread');
    comparisonLayer.append(thread);

    for (const point of [start, end]) {
      const node = document.createElementNS(SVG_NS, 'circle');
      node.setAttribute('cx', point.x);
      node.setAttribute('cy', point.y);
      node.setAttribute('r', 3);
      node.setAttribute('class', 'comparison-node');
      comparisonLayer.append(node);
    }

    const label = document.createElementNS(SVG_NS, 'text');
    label.setAttribute('x', arc.label.x);
    label.setAttribute('y', arc.label.y);
    label.setAttribute('class', 'comparison-label');
    label.textContent = `${isoA} × ${isoB}`;
    comparisonLayer.append(label);
  };

  svg.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      moved: false,
      captured: false
    };
  });

  svg.addEventListener('pointermove', (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (!drag.moved && distance < 3) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.captured = true;
      svg.setPointerCapture(event.pointerId);
      svg.classList.add('is-dragging');
    }
    const current = clientToMap(event.clientX, event.clientY);
    const previous = clientToMap(drag.lastX, drag.lastY);
    view = panMapView(view, current.x - previous.x, current.y - previous.y, viewWidth, viewHeight);
    applyView();
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
  });

  const endDrag = (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.moved) suppressClickUntil = performance.now() + 250;
    if (drag.captured) svg.releasePointerCapture(event.pointerId);
    drag = null;
    svg.classList.remove('is-dragging');
  };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);

  svg.addEventListener('wheel', (event) => {
    event.preventDefault();
    const point = clientToMap(event.clientX, event.clientY);
    const factor = Math.exp(-event.deltaY * 0.0015);
    zoomAt(point, factor);
  }, { passive: false });

  svg.addEventListener('dblclick', (event) => {
    event.preventDefault();
    zoomAt(clientToMap(event.clientX, event.clientY), 1.6);
  });

  document.querySelector('#map-zoom-in')?.addEventListener('click', () => zoomCenter(1.35));
  document.querySelector('#map-zoom-out')?.addEventListener('click', () => zoomCenter(1 / 1.35));
  document.querySelector('#map-reset')?.addEventListener('click', reset);
  applyView();
  return { setComparison, clearComparison };
}
