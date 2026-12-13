export const PERSPECTIVES = Object.freeze({
  'cn-us': { key: 'cn-us', label: 'CHINA → UNITED STATES', lens: 'Chinese media lens' },
  'us-cn': { key: 'us-cn', label: 'UNITED STATES → CHINA', lens: 'U.S. mainstream media lens' }
});

export function normalizePerspective(value) {
  return value === 'us-cn' ? 'us-cn' : 'cn-us';
}
