const URL_OK = (value) => !value || /^https?:\/\//.test(value);
const STATUS_OK = (status) => ['live', 'cached', 'demo'].includes(status);

export function validateCnEsSnapshot(value) {
  const ok = Boolean(
    value && value.version === 1 && value.edition === 'edition-09' && value.perspective === 'cn-es'
    && STATUS_OK(value.status) && value.sourceLanguage === 'zh-CN'
    && value.visualStyle === 'chinese-dougong-bracketry' && value.dissolveStyle === 'sequential-dougong-dismantle'
    && value.article?.title && URL_OK(value.article.url)
    && value.theme?.palette?.length >= 6 && typeof value.theme?.scene === 'string'
    && Number.isInteger(value.theme?.bracketCount) && Number.isInteger(value.theme?.tierCount)
    && Number.isInteger(value.seed)
  );
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_CN_ES_SNAPSHOT' };
}

export function validateEsCnSnapshot(value) {
  const ok = Boolean(
    value && value.version === 1 && value.edition === 'edition-09' && value.perspective === 'es-cn'
    && STATUS_OK(value.status) && value.sourceLanguage === 'es'
    && value.visualStyle === 'gaudi-organic-architecture' && value.dissolveStyle === 'gaudi-wobble-dissolve'
    && value.article?.title && URL_OK(value.article.url)
    && value.theme?.palette?.length >= 6 && typeof value.theme?.scene === 'string'
    && Number.isInteger(value.theme?.towerCount) && typeof value.theme?.mosaicDensity === 'number'
    && Number.isInteger(value.seed)
  );
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_ES_CN_SNAPSHOT' };
}
