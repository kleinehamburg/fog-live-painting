const URL_OK = (value) => !value || /^https?:\/\//.test(value);
const STATUS_OK = (status) => ['live', 'cached', 'demo'].includes(status);

export function validateCnJpSnapshot(value) {
  const ok = Boolean(
    value && value.version === 1 && value.edition === 'edition-07' && value.perspective === 'cn-jp'
    && STATUS_OK(value.status) && value.sourceLanguage === 'zh-CN'
    && value.visualStyle === 'blue-and-white-porcelain' && value.dissolveStyle === 'porcelain-crack-shatter'
    && value.article?.title && URL_OK(value.article.url)
    && value.theme?.palette?.length >= 5
    && typeof value.theme?.motif === 'string' && Number.isInteger(value.seed)
  );
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_CN_JP_SNAPSHOT' };
}

export function validateJpCnSnapshot(value) {
  const ok = Boolean(
    value && value.version === 1 && value.edition === 'edition-07' && value.perspective === 'jp-cn'
    && STATUS_OK(value.status) && value.sourceLanguage === 'ja'
    && value.visualStyle === 'polka-dot-contemporary-art' && value.dissolveStyle === 'polka-dot-bounce-exit'
    && value.article?.title && URL_OK(value.article.url)
    && value.theme?.palette?.length >= 6
    && typeof value.theme?.scene === 'string'
    && Number.isInteger(value.theme?.fieldCount) && Number.isInteger(value.seed)
  );
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_JP_CN_SNAPSHOT' };
}
