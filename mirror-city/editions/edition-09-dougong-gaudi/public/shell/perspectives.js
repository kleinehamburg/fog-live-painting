export const PERSPECTIVES = Object.freeze({
  'cn-es': { key: 'cn-es', label: 'CHINA → SPAIN', lens: 'Chinese media lens · dougong bracket architecture' },
  'es-cn': { key: 'es-cn', label: 'SPAIN → CHINA', lens: 'Spanish media lens · Gaudí organic architecture' }
});

export function normalizePerspective(value) {
  return value === 'es-cn' ? 'es-cn' : 'cn-es';
}
