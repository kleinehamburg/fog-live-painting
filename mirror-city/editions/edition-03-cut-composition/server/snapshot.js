const URL_OK = (value) => !value || /^https?:\/\//.test(value);

export function validateCnRuSnapshot(value) {
  const ok = Boolean(value && value.version === 1 && value.edition === 'edition-03' && value.perspective === 'cn-ru' && ['live', 'cached', 'demo'].includes(value.status) && value.sourceLanguage === 'zh-CN' && value.visualStyle === 'chinese-paper-cut' && value.dissolveStyle === 'segmented-cut-fall' && value.article?.title && URL_OK(value.article.url) && value.theme?.palette?.length >= 4 && Number.isInteger(value.seed));
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_CN_RU_SNAPSHOT' };
}

export function validateRuCnSnapshot(value) {
  const ok = Boolean(value && value.version === 1 && value.edition === 'edition-03' && value.perspective === 'ru-cn' && ['live', 'cached', 'demo'].includes(value.status) && value.sourceLanguage === 'ru-RU' && value.visualStyle === 'kandinsky-inspired-nonobjective' && value.dissolveStyle === 'point-line-plane-escape' && value.article?.title && URL_OK(value.article.url) && value.theme?.palette?.length >= 4 && Number.isInteger(value.seed));
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_RU_CN_SNAPSHOT' };
}
