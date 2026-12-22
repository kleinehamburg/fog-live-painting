const cleanText = (value) => String(value || '').replace(/\s+/g, ' ').trim();

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function normalizeStatus(value) {
  const text = cleanText(value);
  const upper = text.toUpperCase();
  if (!text) return 'READING';
  if (/^LIVE\b/.test(upper) || /\bLIVE\b/.test(upper)) return 'LIVE';
  if (upper.includes('CACHE')) return 'CACHED';
  if (upper.includes('DEMO')) return 'DEMO';
  if (upper.includes('READ') || upper.includes('LOAD') || upper.includes('CONNECT') || upper.includes('GENERAT')) return 'READING';
  return upper.slice(0, 16);
}

function pickText(doc, selectors) {
  for (const selector of selectors) {
    const node = doc.querySelector(selector);
    const text = cleanText(node?.textContent);
    if (text) return text;
  }
  return '';
}

function dissolveState(doc) {
  const target = doc.querySelector('#dissolve, #dissolve-button');
  if (!target) return null;
  const labelEl = target.querySelector('span');
  const detailEl = target.querySelector('small');
  const directText = Array.from(target.childNodes)
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent)
    .join(' ');
  const full = cleanText(target.textContent);
  const detail = detailEl ? cleanText(detailEl.textContent) : '';
  let label = labelEl ? cleanText(labelEl.textContent) : cleanText(directText);
  if (!label) label = detail ? full.replace(detail, '').trim() : full;
  if (!label) label = 'DISSOLVE & REINTERPRET';
  const disabled = Boolean(target.disabled);
  return {
    label,
    detail: detail || (disabled ? 'Reinterpreting the same report…' : 'Same report, new image'),
    disabled
  };
}

function initShellChrome() {
  const stage = document.querySelector('.dual-stage');
  if (!stage || stage.dataset.shellChrome === 'true') return;
  const identity = stage.querySelector('.dual-identity');
  const switchNav = stage.querySelector('.perspective-switch');
  const surfaces = stage.querySelector('.perspective-surfaces');
  const announcer = stage.querySelector('#perspective-announcer');
  if (!switchNav || !surfaces) return;
  const frames = Array.from(surfaces.querySelectorAll('.perspective-frame'));
  if (!frames.length) return;

  stage.dataset.shellChrome = 'true';
  stage.classList.add('shell-chrome');
  document.documentElement.classList.add('shell-chrome-html');
  document.body.classList.add('shell-chrome-body');

  const topbar = make('header', 'shell-topbar');
  const topLeft = make('div', 'shell-topbar-left');
  const topCenter = make('div', 'shell-topbar-center');
  const topRight = make('div', 'shell-topbar-right');
  if (identity) topLeft.appendChild(identity);
  topCenter.appendChild(switchNav);

  const statusBadge = make('span', 'shell-status', 'READING');
  const soundButton = make('button', 'shell-control shell-sound', 'Sound: Off');
  soundButton.type = 'button';
  soundButton.hidden = true;
  soundButton.setAttribute('aria-pressed', 'false');
  const pauseButton = make('button', 'shell-control shell-pause', 'Pause');
  pauseButton.type = 'button';
  topRight.append(statusBadge, soundButton, pauseButton);
  topbar.append(topLeft, topCenter, topRight);

  const artSlot = make('div', 'shell-art-slot');
  surfaces.remove();
  artSlot.appendChild(surfaces);

  const editorial = make('footer', 'shell-editorial');
  const storyButton = make('button', 'shell-story');
  storyButton.type = 'button';
  const storyMeta = make('span', 'shell-story-meta');
  const sourceEl = make('small', 'shell-source', 'SOURCE · CONNECTING');
  const languageEl = make('em', 'shell-language', 'Reported perspective');
  const themeEl = make('b', 'shell-theme', 'Generating');
  storyMeta.append(sourceEl, languageEl, themeEl);
  const headlineEl = make('span', 'shell-headline', 'Reading today’s reports…');
  const storyMore = make('span', 'shell-story-more', 'View evidence +');
  storyButton.append(storyMeta, headlineEl, storyMore);

  const dissolveButton = make('button', 'shell-dissolve');
  dissolveButton.type = 'button';
  const dissolveLabel = make('span', 'shell-dissolve-label', 'DISSOLVE & REINTERPRET');
  const dissolveDetail = make('small', 'shell-dissolve-detail', 'Same report, new image');
  dissolveButton.append(dissolveLabel, dissolveDetail);
  editorial.append(storyButton, dissolveButton);

  Array.from(stage.children).forEach((child) => {
    if (child !== announcer) child.remove();
  });
  stage.append(topbar, artSlot, editorial);
  if (announcer) stage.appendChild(announcer);

  let activeFrame = null;
  let fitFrame = 0;

  function prepareFrame(frame) {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.documentElement) return;
      doc.documentElement.classList.add('lens-canvas-only');
      if (doc.body) doc.body.classList.add('lens-canvas-only');
    } catch {
      /* Same-origin frames are expected; ignore an unavailable document. */
    }
  }

  function findActiveFrame() {
    return frames.find((frame) => frame.classList.contains('is-active')) || frames[0] || null;
  }

  function syncNow() {
    if (!activeFrame) return;
    let doc;
    try { doc = activeFrame.contentDocument; } catch { return; }
    if (!doc || !doc.documentElement) return;
    prepareFrame(activeFrame);

    const source = pickText(doc, ['#sourceName', '#source-name', '#storySource', '.story-meta small', '.source-language']);
    const theme = pickText(doc, ['#theme', '#theme-tag', '#story .story-meta b', '.story-meta b']);
    const language = pickText(doc, ['#story .story-meta em', '.story-meta em', '.source-language']);
    const headline = pickText(doc, ['#headline']);
    const status = pickText(doc, ['#status', '#status-text', '.status-pill', '.status']);

    sourceEl.textContent = source || 'SOURCE · CONNECTING';
    themeEl.textContent = theme || 'Generating';
    languageEl.textContent = language || 'Reported perspective';
    headlineEl.textContent = headline || 'Reading today’s reports…';
    statusBadge.textContent = normalizeStatus(status);

    const pauseTarget = doc.querySelector('#pause, #pause-button');
    if (pauseTarget) {
      pauseButton.hidden = false;
      pauseButton.textContent = cleanText(pauseTarget.textContent) || 'Pause';
      pauseButton.disabled = Boolean(pauseTarget.disabled);
    } else {
      pauseButton.hidden = true;
    }

    const soundTarget = doc.querySelector('#sound');
    if (soundTarget) {
      soundButton.hidden = false;
      soundButton.textContent = cleanText(soundTarget.textContent) || 'Sound: Off';
      soundButton.setAttribute('aria-pressed', soundTarget.getAttribute('aria-pressed') || 'false');
    } else {
      soundButton.hidden = true;
      soundButton.setAttribute('aria-pressed', 'false');
    }

    const dissolve = dissolveState(doc);
    if (dissolve) {
      dissolveLabel.textContent = dissolve.label;
      dissolveDetail.textContent = dissolve.detail;
      dissolveButton.disabled = dissolve.disabled;
    } else {
      dissolveLabel.textContent = 'DISSOLVE & REINTERPRET';
      dissolveDetail.textContent = 'Waiting for perspective…';
      dissolveButton.disabled = true;
    }
  }

  function setActiveFrame(frame) {
    if (!frame) return;
    activeFrame = frame;
    prepareFrame(frame);
    syncNow();
  }

  function fitArtwork() {
    const rect = artSlot.getBoundingClientRect();
    const availableWidth = Math.max(0, rect.width);
    const availableHeight = Math.max(0, rect.height);
    if (!availableWidth || !availableHeight) return;
    const width = Math.max(1, Math.floor(Math.min(availableWidth, availableHeight * 16 / 9)));
    const height = Math.max(1, Math.floor(width * 9 / 16));
    surfaces.style.width = `${width}px`;
    surfaces.style.height = `${height}px`;
  }

  function scheduleFit() {
    if (fitFrame) cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(() => {
      fitFrame = 0;
      fitArtwork();
    });
  }

  frames.forEach((frame) => {
    frame.addEventListener('load', () => {
      prepareFrame(frame);
      if (frame.classList.contains('is-active') || !activeFrame) setActiveFrame(frame);
      else syncNow();
    });
    prepareFrame(frame);
  });

  const observer = new MutationObserver(() => {
    const next = findActiveFrame();
    if (next !== activeFrame) setActiveFrame(next);
    else syncNow();
  });
  frames.forEach((frame) => observer.observe(frame, { attributes: true, attributeFilter: ['class'] }));

  switchNav.addEventListener('click', () => {
    setTimeout(() => {
      const next = findActiveFrame();
      if (next !== activeFrame) setActiveFrame(next);
      else syncNow();
    }, 0);
  });

  pauseButton.addEventListener('click', () => {
    const doc = activeFrame?.contentDocument;
    const target = doc?.querySelector('#pause, #pause-button');
    if (!target) return;
    target.click();
    setTimeout(syncNow, 40);
  });

  soundButton.addEventListener('click', () => {
    const doc = activeFrame?.contentDocument;
    const target = doc?.querySelector('#sound');
    if (!target) return;
    target.click();
    setTimeout(syncNow, 80);
    setTimeout(syncNow, 420);
  });

  storyButton.addEventListener('click', () => {
    const doc = activeFrame?.contentDocument;
    const target = doc?.querySelector('#story, #story-strip');
    if (target) target.click();
  });

  dissolveButton.addEventListener('click', () => {
    const doc = activeFrame?.contentDocument;
    const target = doc?.querySelector('#dissolve, #dissolve-button');
    if (!target || target.disabled) return;
    target.click();
    setTimeout(syncNow, 60);
    setTimeout(syncNow, 400);
  });

  if ('ResizeObserver' in window) new ResizeObserver(scheduleFit).observe(artSlot);
  window.addEventListener('resize', scheduleFit);
  setActiveFrame(findActiveFrame());
  scheduleFit();
  setInterval(syncNow, 300);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initShellChrome, { once: true });
else initShellChrome();
