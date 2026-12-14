import { COPY } from './copy.js';
import { renderTimeline } from './timeline.js';

export function renderDossier(root, { model, onSelectTerm, onOpenAudit, onOpenForecast, onOpenMap, onToggleGhost }) {
  const term = model.selectedTerm;
  const birth = term.birthSignConfidence === 'boundary'
    ? `${term.birthSign.toUpperCase()} / ${term.alternateBirthSign.toUpperCase()}`
    : term.birthSign.toUpperCase();
  const relationText = model.alternateRelation && model.alternateRelation !== model.relation
    ? `${model.relation.toUpperCase()} / ${model.alternateRelation.toUpperCase()}`
    : model.relation.toUpperCase();
  const boundaryText = term.birthSignConfidence === 'boundary'
    ? `${COPY.boundaryCase}: ${term.birthSign[0].toUpperCase() + term.birthSign.slice(1)} under Lunar New Year; ${term.alternateBirthSign[0].toUpperCase() + term.alternateBirthSign.slice(1)} under Gregorian-year convention.`
    : '';
  const mainCoverage = `${model.coverage.mainCurated}/${model.coverage.mainTotal}`;
  const ghostCoverage = `${model.coverage.ghostCurated}/${model.coverage.ghostTotal}`;
  const coverageText = model.hasGhost ? `MAIN ${mainCoverage} · GHOST ${ghostCoverage}` : `CURATED ${model.coverage.mainCurated}/${model.coverage.mainTotal}`;
  const archiveLayer = term.layer === 'ghost' ? 'GHOST ARCHIVE' : 'MAIN ARCHIVE';
  root.innerHTML = `
    <section class="dossier">
      <header class="dossier-header">
        <p class="eyebrow">${archiveLayer}</p>
        <h2>${model.country.name}</h2>
        <p class="office-definition">OFFICE: ${model.country.officeDefinition}</p>
        <p class="archive-span">${model.country.archiveStart}-${model.country.archiveEnd} · ${coverageText}</p>
      </header>
      ${model.hasGhost ? `<button class="ghost-toggle text-button" type="button">${model.showGhost ? 'HIDE GHOST LAYER' : 'SHOW GHOST LAYER'}</button>` : ''}
      <div id="timeline-slot" class="timeline-slot"></div>
      <article class="term-panel">
        <p class="eyebrow">SELECTED TERM · ${term.label}</p>
        <h3>${term.name}</h3>
        <div class="term-signs">
          <span>${COPY.birthSign}: <strong>${birth}</strong></span>
          <span>${COPY.termSign}: <strong>${term.termSign.toUpperCase()}</strong></span>
          <span>ZODIAC READING: <strong>${relationText}</strong></span>
        </div>
        ${boundaryText ? `<p class="boundary-note">${boundaryText}</p>` : ''}
        ${term.layer === 'ghost' ? '<p class="ghost-note">GHOST ARCHIVE · SELECTIVE EVIDENCE FOR CONTINUITY</p>' : ''}
        <h4>NATIONAL WEATHER</h4>
        ${model.evidenceStatus === 'pending' ? `<p class="pending-note">EVIDENCE PENDING</p>` : `
          <div class="weather-grid">
            ${model.axes.map((axis) => `
              <section class="weather-axis">
                <h5>${axis.label}</h5>
                ${axis.events.map((event) => `<p><strong>${event.displayTitle}</strong><span>${event.displayDescription}</span></p>`).join('')}
              </section>
            `).join('')}
          </div>
        `}
        <div class="reading-grid">
          <section><h4>RECORD</h4><p>${term.recordSummary ?? `${term.name} · ${term.label}`}</p></section>
          <section><h4>ZODIAC READING</h4><p>${term.zodiacReading ?? relationText}</p></section>
          <section><h4>${COPY.counterReading}</h4><p>${model.evidenceStatus === 'pending' ? 'Evidence not yet curated.' : (term.counterReading ?? 'The zodiac reading does not resolve the historical mixture.')}</p></section>
        </div>
        <div class="term-actions">
          <button class="primary-button audit-button" type="button">${COPY.openAudit}</button>
          <button class="primary-button forecast-button" type="button">RUN FUTURE FORECAST</button>
          <button class="text-button map-button" type="button">EXPLORE MAP</button>
        </div>
      </article>
      <footer class="sources-line">SOURCES: ${model.sources.join(' · ')}</footer>
    </section>
  `;
  renderTimeline(root.querySelector('#timeline-slot'), {
    terms: model.terms,
    selectedTermId: term.id,
    onSelect: onSelectTerm
  });
  root.querySelector('.audit-button').addEventListener('click', onOpenAudit);
  root.querySelector('.forecast-button').addEventListener('click', onOpenForecast);
  root.querySelector('.map-button').addEventListener('click', onOpenMap);
  root.querySelector('.ghost-toggle')?.addEventListener('click', onToggleGhost);
}
