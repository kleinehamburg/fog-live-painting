export const PERSPECTIVES = Object.freeze({
  'cn-it': { key: 'cn-it', label: 'CHINA → ITALY', lens: 'Chinese media lens · Sichuan face-changing' },
  'it-cn': { key: 'it-cn', label: 'ITALY → CHINA', lens: 'Italian media lens · opera, tenor and curtain call' }
});

export function normalizePerspective(value) {
  return value === 'it-cn' ? 'it-cn' : 'cn-it';
}
