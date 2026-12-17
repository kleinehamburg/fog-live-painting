export const PERSPECTIVES = Object.freeze({
  'cn-jp': { key: 'cn-jp', label: 'CHINA → JAPAN', lens: 'Chinese media lens · blue-and-white porcelain' },
  'jp-cn': { key: 'jp-cn', label: 'JAPAN → CHINA', lens: 'Japanese media lens · polka-dot art' }
});

export function normalizePerspective(value) {
  return value === 'jp-cn' ? 'jp-cn' : 'cn-jp';
}
