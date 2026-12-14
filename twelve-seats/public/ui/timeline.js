export function renderTimeline(root, { terms, selectedTermId, onSelect }) {
  root.innerHTML = `
    <div class="timeline-track" role="list" aria-label="Leader timeline">
      ${terms.map((term) => `
        <button class="timeline-seal ${term.layer === 'ghost' ? 'timeline-seal--ghost' : ''} ${term.id === selectedTermId ? 'is-selected' : ''}" type="button" role="listitem" data-term-id="${term.id}" aria-label="${term.name}, ${term.label}">
          <span class="timeline-years">${term.layer === 'ghost' ? 'GHOST · ' : ''}${term.label}</span>
          <span class="timeline-sign">${term.birthSign.toUpperCase()}</span>
          <span class="timeline-name">${term.name}</span>
        </button>
      `).join('')}
    </div>
  `;
  root.querySelectorAll('[data-term-id]').forEach((button) => {
    button.addEventListener('click', () => onSelect(button.dataset.termId));
  });
}
