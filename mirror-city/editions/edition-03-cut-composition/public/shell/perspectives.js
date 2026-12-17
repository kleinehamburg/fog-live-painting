export const PERSPECTIVES = Object.freeze({
  'cn-ru': { key: 'cn-ru', label: 'CHINA → RUSSIA', lens: 'Chinese media lens · traditional paper-cutting' },
  'ru-cn': { key: 'ru-cn', label: 'RUSSIA → CHINA', lens: 'Russian media lens · non-objective composition' }
});
export function normalizePerspective(value) { return value === 'ru-cn' ? 'ru-cn' : 'cn-ru'; }
