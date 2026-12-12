const STATUSES = new Set(['live', 'cached', 'demo']);
const COLORS = /^#[0-9a-f]{6}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const bounded = (value, max) =>
  typeof value === 'string' && value.length > 0 && value.length <= max;

const stringArray = (value, min, max) =>
  Array.isArray(value)
  && value.length >= min
  && value.length <= max
  && value.every((item) => bounded(item, 32));

const isUrl = (value) => {
  if (value === '') return true;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

export function validateSnapshot(value) {
  const theme = value?.theme;
  const valid = Boolean(value)
    && value.version === 3
    && STATUSES.has(value.status)
    && DAY.test(value.day)
    && value.lens === 'Chinese media'
    && value.subject === 'United States'
    && value.cityProfile === 'meridian-composite-us'
    && value.visualStyle === 'chinese-ink-urban-map'
    && value.renderMode === 'flat-2d'
    && value.dissolveStyle === 'ink-fireworks'
    && value.contentLanguage === 'zh-CN'
    && value.uiLanguage === 'en'
    && bounded(value.article?.title, 240)
    && bounded(value.article?.summary, 800)
    && isUrl(value.article?.url)
    && bounded(value.source?.name, 40)
    && isUrl(value.source?.url)
    && bounded(theme?.id, 32)
    && bounded(theme?.label, 64)
    && bounded(theme?.category, 24)
    && bounded(theme?.district, 64)
    && bounded(theme?.hero, 40)
    && Array.isArray(theme?.palette)
    && theme.palette.length === 4
    && theme.palette.every((color) => COLORS.test(color))
    && stringArray(theme?.supporting, 2, 8)
    && stringArray(theme?.people, 2, 8)
    && stringArray(theme?.traffic, 1, 8)
    && stringArray(theme?.activities, 2, 8)
    && stringArray(theme?.motif, 1, 4)
    && Number.isInteger(value.seed)
    && value.reasoning
    && Array.isArray(value.reasoning.matchedTitleTerms)
    && Array.isArray(value.reasoning.matchedSummaryTerms)
    && Number.isFinite(value.reasoning.categoryScore)
    && typeof value.reasoning.fallback === 'boolean';

  return valid ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_SNAPSHOT' };
}
