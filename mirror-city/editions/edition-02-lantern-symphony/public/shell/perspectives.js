export const PERSPECTIVES = Object.freeze({
  'cn-de': { key: 'cn-de', label: 'CHINA → GERMANY', lens: 'Chinese media lens · Lingnan fish lanterns' },
  'de-cn': { key: 'de-cn', label: 'GERMANY → CHINA', lens: 'German media lens · classical symphony' }
});

export function normalizePerspective(value) {
  return value === 'de-cn' ? 'de-cn' : 'cn-de';
}
