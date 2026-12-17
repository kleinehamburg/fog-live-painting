const URL_OK = (value) => !value || /^https?:\/\//.test(value);
const STATUS_OK = (status) => ['live', 'cached', 'demo'].includes(status);

export function validateCnItSnapshot(value) {
  const ok = Boolean(
    value && value.version === 1 && value.edition === 'edition-08' && value.perspective === 'cn-it'
    && STATUS_OK(value.status) && value.sourceLanguage === 'zh-CN'
    && value.visualStyle === 'sichuan-opera-face-changing' && value.dissolveStyle === 'accelerating-mask-change'
    && value.article?.title && URL_OK(value.article.url)
    && value.theme?.palette?.length >= 6
    && typeof value.theme?.motif === 'string' && Number.isInteger(value.theme?.maskCount)
    && Number.isInteger(value.seed)
  );
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_CN_IT_SNAPSHOT' };
}

export function validateItCnSnapshot(value) {
  const ok = Boolean(
    value && value.version === 1 && value.edition === 'edition-08' && value.perspective === 'it-cn'
    && STATUS_OK(value.status) && value.sourceLanguage === 'it'
    && value.visualStyle === 'italian-opera-stage' && value.dissolveStyle === 'curtain-call-reveal'
    && value.article?.title && URL_OK(value.article.url)
    && value.theme?.palette?.length >= 6
    && typeof value.theme?.scene === 'string'
    && Number.isInteger(value.theme?.ariaSeed) && Number.isInteger(value.theme?.tempo)
    && Number.isInteger(value.seed)
  );
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_IT_CN_SNAPSHOT' };
}
