export const PERSPECTIVES = Object.freeze({
  'cn-eg': { key: 'cn-eg', label: 'CHINA → EGYPT', lens: 'Chinese media lens · guzheng, high mountains and flowing water' },
  'eg-cn': { key: 'eg-cn', label: 'EGYPT → CHINA', lens: 'Egyptian media lens · ancient Egyptian mural and golden sunlight' }
});

export function normalizePerspective(value) {
  return value === 'eg-cn' ? 'eg-cn' : 'cn-eg';
}
