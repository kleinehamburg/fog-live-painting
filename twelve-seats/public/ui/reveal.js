import { COPY } from './copy.js';

export function renderReveal(root, { model, guess, confidence, systemResult, onOpenDossier }) {
  const birth = model.birthSignConfidence === 'boundary'
    ? `${model.birthSign.toUpperCase()} / ${model.alternateBirthSign.toUpperCase()}`
    : model.birthSign.toUpperCase();
  const system = systemResult
    ? `<p class="system-result">BLIND ORACLE: ${systemResult.map((item) => `${item.sign.toUpperCase()} ${(item.probability * 100).toFixed(1)}%`).join(' · ')}</p>`
    : '';
  root.innerHTML = `
    <section class="reveal">
      <p class="eyebrow">REVEAL</p>
      <h2>${model.leaderName}</h2>
      <p class="term-label">${model.countryName} · ${model.termLabel}</p>
      <div class="reveal-grid">
        <article><span>YOUR GUESS</span><strong>${guess.toUpperCase()}</strong><small>${confidence.toUpperCase()} CONFIDENCE</small></article>
        <article><span>${COPY.birthSign}</span><strong>${birth}</strong><small>${model.birthSignConfidence === 'boundary' ? COPY.boundaryCase : ''}</small></article>
        <article><span>${COPY.termSign}</span><strong>${model.termSign.toUpperCase()}</strong><small>GREGORIAN-YEAR CONVENTION</small></article>
        <article><span>ZODIAC READING</span><strong>${model.relation.toUpperCase()}${model.alternateRelation ? ` / ${model.alternateRelation.toUpperCase()}` : ''}</strong><small>INTERPRETIVE LAYER</small></article>
      </div>
      ${system}
      <blockquote>${model.counterReading}</blockquote>
      <button class="primary-button" type="button">${COPY.openDossier}</button>
      <p class="disclaimer">${COPY.disclaimer}</p>
    </section>
  `;
  root.querySelector('button').addEventListener('click', onOpenDossier);
}
