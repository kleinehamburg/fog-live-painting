export const PERSPECTIVES = Object.freeze({ 'cn-fr': { key: 'cn-fr', label: 'CHINA → FRANCE', lens: 'Chinese media lens · Su embroidery' }, 'fr-cn': { key: 'fr-cn', label: 'FRANCE → CHINA', lens: 'French media lens · Impressionist painting' } });
export function normalizePerspective(value) { return value === 'fr-cn' ? 'fr-cn' : 'cn-fr'; }
