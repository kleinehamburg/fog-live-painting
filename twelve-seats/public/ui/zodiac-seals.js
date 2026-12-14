const SEALS = [
  { id: 'rat', label: 'RAT', glyph: '\u9F20' },
  { id: 'ox', label: 'OX', glyph: '\u725B' },
  { id: 'tiger', label: 'TIGER', glyph: '\u864E' },
  { id: 'rabbit', label: 'RABBIT', glyph: '\u5154' },
  { id: 'dragon', label: 'DRAGON', glyph: '\u9F8D' },
  { id: 'snake', label: 'SNAKE', glyph: '\u86C7' },
  { id: 'horse', label: 'HORSE', glyph: '\u99AC' },
  { id: 'goat', label: 'GOAT', glyph: '\u7F8A' },
  { id: 'monkey', label: 'MONKEY', glyph: '\u7334' },
  { id: 'rooster', label: 'ROOSTER', glyph: '\u9DC4' },
  { id: 'dog', label: 'DOG', glyph: '\u72D7' },
  { id: 'pig', label: 'PIG', glyph: '\u8C6C' }
];

const toRadians = (degrees) => (degrees * Math.PI) / 180;

export function renderZodiacSealPattern() {
  const centerX = 800;
  const centerY = 460;
  const radiusX = 565;
  const radiusY = 330;
  const medallions = SEALS.map((seal, index) => {
    const angle = -90 + index * 30;
    const radians = toRadians(angle);
    const x = centerX + Math.cos(radians) * radiusX;
    const y = centerY + Math.sin(radians) * radiusY;
    const labelY = y + (Math.sin(radians) >= 0 ? 65 : -55);
    return `
      <g class="zodiac-seal-medallion" data-seal="${seal.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
        <circle r="48"></circle>
        <circle class="zodiac-seal-medallion__inner" r="40"></circle>
        <text class="zodiac-seal-glyph" x="0" y="1" text-anchor="middle" dominant-baseline="central">${seal.glyph}</text>
        <text class="zodiac-seal-label" x="0" y="${labelY - y}">${String(index + 1).padStart(2, '0')} · ${seal.label}</text>
      </g>
    `;
  }).join('');
  return `
    <svg class="zodiac-seal-pattern" viewBox="0 0 1600 920" aria-hidden="true" focusable="false">
      <g class="zodiac-orbit-rotor">
        <ellipse class="zodiac-orbit" cx="${centerX}" cy="${centerY}" rx="${radiusX}" ry="${radiusY}"></ellipse>
        <ellipse class="zodiac-orbit zodiac-orbit--inner" cx="${centerX}" cy="${centerY}" rx="470" ry="255"></ellipse>
        <g class="zodiac-axis">
          <path d="M${centerX - radiusX - 25} ${centerY}H${centerX + radiusX + 25}M${centerX} ${centerY - radiusY - 25}V${centerY + radiusY + 25}"></path>
          <circle cx="${centerX}" cy="${centerY}" r="118"></circle>
          <circle cx="${centerX}" cy="${centerY}" r="6"></circle>
        </g>
        ${medallions}
      </g>
    </svg>
  `;
}

export const ZODIAC_SEALS = SEALS.map(({ id, label, glyph }) => ({ id, label, glyph }));
