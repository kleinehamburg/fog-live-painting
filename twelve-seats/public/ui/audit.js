import { COPY } from './copy.js';

function bar(item) {
  return `<li><span>${item.sign.toUpperCase()}</span><span class="prob-track"><i style="width:${(item.probability * 100).toFixed(1)}%"></i></span><strong>${(item.probability * 100).toFixed(1)}%</strong></li>`;
}

export function renderAudit(root, { model, sourceIds, onNewTest, onSave, onBack, onOpenMap }) {
  root.innerHTML = `
    <section class="audit">
      <p class="eyebrow">ORACLE AUDIT CARD</p>
      <h2>${model.actual.toUpperCase()}${model.alternate ? ` / ${model.alternate.toUpperCase()}` : ''}</h2>
      <p class="term-label">${model.boundary ? COPY.boundaryCase : 'HIGH-CONFIDENCE SIGN'} · TERM SIGN: ${model.termSign.toUpperCase()}</p>
      <div class="audit-columns">
        <article>
          <h3>${COPY.hindsightOracle}</h3>
          <ol>${model.hindsight.ranked.map(bar).join('')}</ol>
          <p>ACTUAL RANK: ${model.hindsightRank}</p>
          <h4>EVIDENCE</h4>
          <ul>${(model.hindsight.evidence.length ? model.hindsight.evidence.map((item) => `<li>${item.reason}</li>`) : ['<li>No prior cases are available for this first term.</li>']).join('')}</ul>
        </article>
        <article>
          <h3>${COPY.blindOracle}</h3>
          <ol>${model.blind.ranked.map(bar).join('')}</ol>
          <p>ACTUAL RANK: ${model.blindRank}</p>
          <h4>COUNTEREXAMPLES</h4>
          <ul>${(model.blind.counterexamples.length ? model.blind.counterexamples.map((item) => `<li>${item.reason}</li>`) : ['<li>No prior counterexamples are available for this first term.</li>']).join('')}</ul>
        </article>
      </div>
      <p class="weights">WEIGHTS · BASE ${(model.weights.baseRate * 100).toFixed(0)}% · PRIOR ${(model.weights.priorRelation * 100).toFixed(0)}% · TERM ${(model.weights.termRelation * 100).toFixed(0)}% · EVENT ${(model.weights.eventSimilarity * 100).toFixed(0)}% · TRAJECTORY ${(model.weights.trajectory * 100).toFixed(0)}%</p>
      <p class="hit-rate">TOP-1: ${(model.hitRate.top1 * 100).toFixed(1)}% · TOP-3: ${(model.hitRate.top3 * 100).toFixed(1)}% · ${COPY.randomBaseline}: 8.3% / 25.0%</p>
      <p class="hit-rate">EVALUATED: ${model.hitRate.evaluated} · BOUNDARY CASES EXCLUDED: ${model.hitRate.excludedBoundary}</p>
      <p class="sources-line">SOURCES: ${sourceIds.join(' · ')}</p>
      <div class="term-actions">
        <button class="primary-button new-audit" type="button">NEW BLIND TEST</button>
        <button class="primary-button save-audit" type="button">SAVE AUDIT CARD</button>
        <button class="text-button back-audit" type="button">BACK TO DOSSIER</button>
        <button class="text-button map-audit" type="button">BACK TO MAP</button>
      </div>
      <p class="disclaimer">${COPY.disclaimer}</p>
    </section>
  `;
  root.querySelector('.new-audit').addEventListener('click', onNewTest);
  root.querySelector('.save-audit').addEventListener('click', onSave);
  root.querySelector('.back-audit').addEventListener('click', onBack);
  root.querySelector('.map-audit').addEventListener('click', onOpenMap);
}
