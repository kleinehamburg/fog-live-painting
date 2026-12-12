const STATUS_LABELS = {
  live: ['LIVE · TODAY', 'Generated from today’s U.S.-related reports'],
  cached: ['CACHED · LAST SUCCESS', 'Refresh failed; showing the most recent successful city'],
  demo: ['DEMO · FICTIONAL CITY', 'No usable U.S.-related report is available; showing the demonstration city']
};

const formatToken = (value) => String(value || '—')
  .split('-')
  .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
  .join(' ');

const safeText = (value, fallback = '—') => String(value || fallback);

export function createOverlay(root) {
  const byId = (id) => root.querySelector(`#${id}`);
  const elements = {
    statusPill: byId('status-pill'),
    statusText: byId('status-text'),
    sourceName: byId('source-name'),
    themeTag: byId('theme-tag'),
    headline: byId('headline'),
    storyStrip: byId('story-strip'),
    details: byId('details-panel'),
    detailEyebrow: root.querySelector('.detail-eyebrow'),
    detailTitle: byId('detail-title'),
    detailSummary: byId('detail-summary'),
    detailSource: byId('detail-source'),
    detailDate: byId('detail-date'),
    detailTheme: byId('detail-theme'),
    detailDistrict: byId('detail-district'),
    reasoning: byId('reasoning-text'),
    outputBuildings: byId('output-buildings'),
    outputPeople: byId('output-people'),
    outputTraffic: byId('output-traffic'),
    outputActivities: byId('output-activities'),
    articleLink: byId('article-link'),
    refreshButton: byId('refresh-button'),
    demoButton: byId('demo-button'),
    dissolveButton: byId('dissolve-button'),
    closeButton: byId('close-details'),
    pauseButton: byId('pause-button'),
    hideButton: byId('hide-button'),
    fullscreenButton: byId('fullscreen-button'),
    restoreButton: byId('restore-ui'),
    loading: byId('loading-overlay'),
    tooltip: byId('tooltip'),
    toast: byId('status-message')
  };

  let currentSnapshot = null;
  let toastTimer = null;

  function setStatus(status, message = '') {
    const [label, explanation] = STATUS_LABELS[status] || STATUS_LABELS.demo;
    elements.statusPill.dataset.status = status;
    elements.statusPill.classList.remove('is-loading');
    elements.statusText.textContent = message || label;
    elements.statusPill.title = explanation;
  }

  function setWorld(snapshot) {
    currentSnapshot = snapshot;
    const { article, source, theme, reasoning, day } = snapshot;
    setStatus(snapshot.status);
    elements.sourceName.textContent = safeText(source.name);
    elements.themeTag.textContent = safeText(theme.label);
    elements.headline.textContent = safeText(article.title);
    elements.storyStrip.setAttribute('aria-label', `View source evidence: ${article.title}`);
    elements.detailTitle.textContent = safeText(article.title);
    elements.detailSummary.textContent = safeText(article.summary);
    elements.detailSource.textContent = `Source · ${safeText(source.name)}`;
    elements.detailDate.textContent = safeText(day);
    elements.detailTheme.textContent = safeText(theme.label);
    elements.detailDistrict.textContent = safeText(theme.district);
    elements.outputBuildings.textContent = [theme.label, ...theme.supporting].slice(0, 5).map(formatToken).join(' · ');
    elements.outputPeople.textContent = theme.people.map(formatToken).join(' · ');
    elements.outputTraffic.textContent = theme.traffic.map(formatToken).join(' · ');
    elements.outputActivities.textContent = theme.activities.map(formatToken).join(' · ');

    const evidence = [...new Set([...(reasoning.matchedTitleTerms || []), ...(reasoning.matchedSummaryTerms || [])])];
    elements.reasoning.textContent = reasoning.fallback
      ? 'No specific civic object matched the title. A stable fallback theme was chosen from the report identity.'
      : `Matched terms: ${evidence.join(', ')}. These terms determine the featured building, district, civic roles and event pattern.`;

    const url = article.url || '';
    const safeUrl = /^https?:\/\//i.test(url);
    elements.articleLink.hidden = !safeUrl;
    if (safeUrl) elements.articleLink.href = url;
    else elements.articleLink.removeAttribute('href');
  }

  function openDetails(item = null) {
    if (!currentSnapshot) return;
    elements.detailEyebrow.textContent = item?.label
      ? `${item.label} / Ink map + Source`
      : 'Ink map / Source translation';
    elements.details.classList.add('is-open');
    elements.details.setAttribute('aria-hidden', 'false');
  }

  function closeDetails() {
    elements.details.classList.remove('is-open');
    elements.details.setAttribute('aria-hidden', 'true');
  }

  function setPaused(paused) {
    elements.pauseButton.textContent = paused ? 'Resume' : 'Pause';
    elements.pauseButton.classList.toggle('is-active', paused);
    elements.pauseButton.setAttribute('aria-label', paused ? 'Resume scene' : 'Pause scene');
  }

  function setBusy(busy, label = 'Regenerating from today’s reports') {
    elements.refreshButton.disabled = busy;
    elements.demoButton.disabled = busy;
    if (busy) {
      elements.statusPill.classList.add('is-loading');
      elements.statusText.textContent = label;
    }
  }

  function setDissolving(active, label = 'DISSOLVE & REINTERPRET') {
    elements.dissolveButton.disabled = active;
    elements.dissolveButton.querySelector('span').textContent = label;
    elements.refreshButton.disabled = active;
    elements.demoButton.disabled = active;
  }

  function setLoading(loading) {
    elements.loading.classList.toggle('is-hidden', !loading);
  }

  function showTooltip(text, x, y) {
    if (!text) {
      hideTooltip();
      return;
    }
    elements.tooltip.textContent = text;
    elements.tooltip.style.left = `${x}px`;
    elements.tooltip.style.top = `${y}px`;
    elements.tooltip.classList.add('is-visible');
    elements.tooltip.setAttribute('aria-hidden', 'false');
  }

  function hideTooltip() {
    elements.tooltip.classList.remove('is-visible');
    elements.tooltip.setAttribute('aria-hidden', 'true');
  }

  function toast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elements.toast.classList.remove('is-visible'), 3000);
  }

  function toggleUi() {
    const hidden = document.body.classList.toggle('ui-hidden');
    if (hidden) closeDetails();
    return hidden;
  }

  function showUi() {
    document.body.classList.remove('ui-hidden');
  }

  return {
    elements,
    setStatus,
    setWorld,
    openDetails,
    closeDetails,
    setPaused,
    setBusy,
    setDissolving,
    setLoading,
    showTooltip,
    hideTooltip,
    toast,
    toggleUi,
    showUi,
    isDetailsOpen: () => elements.details.classList.contains('is-open')
  };
}
