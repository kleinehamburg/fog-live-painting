const URL_OK = (value) => !value || /^https?:\/\//.test(value);
const STATUS_OK = (status) => ['live', 'cached', 'demo'].includes(status);

export function validateCnAfSnapshot(value) {
  const ok = Boolean(
    value && value.version === 1 && value.edition === 'edition-06' && value.perspective === 'cn-af'
    && STATUS_OK(value.status) && value.sourceLanguage === 'zh-CN'
    && value.visualStyle === 'chinese-cursive-calligraphy' && value.dissolveStyle === 'xuan-paper-crumple'
    && value.article?.title && URL_OK(value.article.url)
    && value.theme?.palette?.length >= 5
    && Array.isArray(value.theme?.glyphs) && value.theme.glyphs.length >= 2
    && typeof value.theme?.motif === 'string' && Number.isInteger(value.seed)
  );
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_CN_AF_SNAPSHOT' };
}

export function validateAfCnSnapshot(value) {
  const ok = Boolean(
    value && value.version === 1 && value.edition === 'edition-06' && value.perspective === 'af-cn'
    && STATUS_OK(value.status) && value.sourceLanguage === 'en'
    && value.visualStyle === 'african-wood-carving' && value.dissolveStyle === 'wildlife-migration-sweep'
    && value.article?.title && URL_OK(value.article.url)
    && value.theme?.palette?.length >= 6
    && typeof value.theme?.scene === 'string'
    && Number.isInteger(value.theme?.herdSize) && Number.isInteger(value.seed)
  );
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_AF_CN_SNAPSHOT' };
}
