const URL_OK = (value) => !value || /^https?:\/\//.test(value);

export function validateCnDeSnapshot(value) {
  const ok = Boolean(value && value.version === 1 && value.edition === 'edition-02' && value.perspective === 'cn-de' && ['live', 'cached', 'demo'].includes(value.status) && value.sourceLanguage === 'zh-CN' && value.visualStyle === 'lingnan-fish-lantern' && value.dissolveStyle === 'water-ripple' && value.article?.title && URL_OK(value.article.url) && value.theme?.palette?.length >= 4 && Number.isInteger(value.seed));
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_CN_DE_SNAPSHOT' };
}

export function validateDeCnSnapshot(value) {
  const ok = Boolean(value && value.version === 1 && value.edition === 'edition-02' && value.perspective === 'de-cn' && ['live', 'cached', 'demo'].includes(value.status) && value.sourceLanguage === 'de-DE' && value.visualStyle === 'symphonic-score-city' && value.dissolveStyle === 'orchestral-tutti' && value.article?.title && URL_OK(value.article.url) && value.theme?.instrumentFocus?.length && Number.isInteger(value.seed));
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_DE_CN_SNAPSHOT' };
}
