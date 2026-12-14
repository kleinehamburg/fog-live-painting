const relationLabel = (value) => value ? value.toUpperCase() : 'NO PAIR';
const dateLabel = (value) => value ? value.slice(0, 4) : 'PRESENT';
const pairDate = (pair) => `${dateLabel(pair.start)}-${dateLabel(pair.end)}`;

export function renderCompare(root, { countries, comparison, countryAId, countryBId, onSelectA, onSelectB, onOpenMap }) {
  const options = (selected) => countries.map((country) => `<option value="${country.id}" ${country.id === selected ? 'selected' : ''}>${country.name}</option>`).join('');
  const pairs = comparison?.pairs ?? [];
  const events = comparison?.events ?? [];
  root.innerHTML = `
    <section class="compare">
      <p class="eyebrow">TWO-ARCHIVE COMPARISON</p>
      <h2>${comparison ? `${comparison.countryA.name} × ${comparison.countryB.name}` : 'SELECT TWO ARCHIVES'}</h2>
      <div class="compare-selects">
        <label>ARCHIVE A<select id="compare-a">${options(countryAId)}</select></label>
        <label>ARCHIVE B<select id="compare-b">${options(countryBId)}</select></label>
      </div>
      ${comparison ? `
        <div class="compare-summary">
          <span>${pairs.length} LEADER PAIRS</span>
          <span>${events.length} DIPLOMATIC EVENTS</span>
          <span>${Object.entries(comparison.relationCounts).map(([key, count]) => `${relationLabel(key)} ${count}`).join(' · ')}</span>
        </div>
        <section class="compare-section">
          <h3>LEADER PAIR RIBBON</h3>
          <div class="pair-ribbon">
            ${pairs.map((pair) => `
              <article class="pair-card pair-card--${pair.relation}">
                <span>${pairDate(pair)}</span>
                <strong>${pair.leaderA.name} × ${pair.leaderB.name}</strong>
                <em>${relationLabel(pair.relation)}</em>
              </article>
            `).join('')}
          </div>
        </section>
        <section class="compare-section">
          <h3>DIPLOMATIC RECORD</h3>
          <div class="diplomatic-list">
            ${events.length ? events.map((event) => `
              <article class="diplomatic-event">
                <span>${event.date.slice(0, 4)} · ${relationLabel(event.relation)}</span>
                <strong>${event.title}</strong>
                <p>${event.description}</p>
                ${event.leaderA ? `<small>${event.leaderA} × ${event.leaderB}</small>` : ''}
              </article>
            `).join('') : '<p class="pending-note">NO CURATED DIPLOMATIC EVENTS FOR THIS PAIR</p>'}
          </div>
        </section>
      ` : '<p class="pending-note">Choose two different archives.</p>'}
      <div class="term-actions">
        <button class="text-button compare-map" type="button">BACK TO MAP</button>
      </div>
      <p class="disclaimer">An artistic inference, not a political forecast.</p>
    </section>
  `;
  root.querySelector('#compare-a').addEventListener('change', (event) => onSelectA(event.target.value));
  root.querySelector('#compare-b').addEventListener('change', (event) => onSelectB(event.target.value));
  root.querySelector('.compare-map').addEventListener('click', onOpenMap);
}
