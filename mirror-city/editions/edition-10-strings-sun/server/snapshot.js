const URL_OK = (value) => !value || /^https?:\/\//.test(value);
const STATUS_OK = (status) => ['live', 'cached', 'demo'].includes(status);

export function validateCnEgSnapshot(value) {
  const ok = Boolean(
    value && value.version === 1 && value.edition === 'edition-10' && value.perspective === 'cn-eg'
    && STATUS_OK(value.status) && value.sourceLanguage === 'zh-CN'
    && value.visualStyle === 'chinese-guzheng-shanshui' && value.dissolveStyle === 'mist-veil-reveal'
    && value.article?.title && URL_OK(value.article.url)
    && value.theme?.palette?.length >= 6 && typeof value.theme?.scene === 'string'
    && Number.isInteger(value.theme?.mountainCount) && Number.isInteger(value.theme?.guzhengSeed)
    && Number.isInteger(value.seed)
  );
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_CN_EG_SNAPSHOT' };
}

export function validateEgCnSnapshot(value) {
  const ok = Boolean(
    value && value.version === 1 && value.edition === 'edition-10' && value.perspective === 'eg-cn'
    && STATUS_OK(value.status) && value.sourceLanguage === 'ar/en'
    && value.visualStyle === 'ancient-egyptian-mural' && value.dissolveStyle === 'solar-gold-rise'
    && value.article?.title && URL_OK(value.article.url)
    && value.theme?.palette?.length >= 6 && typeof value.theme?.scene === 'string'
    && Number.isInteger(value.theme?.columnCount) && Number.isInteger(value.theme?.reliefCount)
    && Number.isInteger(value.seed)
  );
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_EG_CN_SNAPSHOT' };
}
