export const PERSPECTIVES = Object.freeze({
  'cn-af': { key: 'cn-af', label: 'CHINA → AFRICA', lens: 'Chinese media lens · cursive calligraphy' },
  'af-cn': { key: 'af-cn', label: 'AFRICA → CHINA', lens: 'African media lens · wood carving' }
});

export function normalizePerspective(value) {
  return value === 'af-cn' ? 'af-cn' : 'cn-af';
}
