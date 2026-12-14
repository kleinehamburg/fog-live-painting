const STATUS = new Set(['active', 'pending']);
const AVAILABILITY = new Set(['unavailable']);
const SOURCE_TYPES = new Set(['primary', 'secondary', 'reference']);
const CONFIDENCE = new Set(['high', 'medium', 'low']);
const SIGNS = new Set(['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig']);
const isString = (value, max = 200) => typeof value === 'string' && value.length > 0 && value.length <= max;
const isUrl = (value) => { try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; } };

export function validateCountries(value) {
  return Array.isArray(value) && value.length > 0 && value.every((country) =>
    isString(country?.id, 32) && isString(country?.name, 80) && /^[A-Z]{3}$/.test(country?.iso3)
    && STATUS.has(country?.status) && (country?.availability === undefined || AVAILABILITY.has(country?.availability)) && isString(country?.officeDefinition, 80)
    && Number.isInteger(country?.archiveStart) && Number.isInteger(country?.archiveEnd)
    && isString(country?.polity, 100)
    && (country?.predecessor === null || isString(country?.predecessor, 100))
  );
}

export function validateSources(value) {
  return Array.isArray(value) && value.length > 0 && value.every((source) =>
    isString(source?.id, 60) && isString(source?.title, 160) && isString(source?.publisher, 100)
    && isUrl(source?.url) && /^\d{4}-\d{2}-\d{2}$/.test(source?.accessed)
    && SOURCE_TYPES.has(source?.type) && CONFIDENCE.has(source?.confidence)
  );
}

export function validateZodiac(value) {
  const pair = (entry) => Array.isArray(entry) && entry.length === 2 && entry.every((sign) => SIGNS.has(sign));
  const group = (entry) => Array.isArray(entry) && entry.length >= 2 && entry.every((sign) => SIGNS.has(sign));
  return Array.isArray(value?.signs) && value.signs.length === 12
    && new Set(value.signs).size === 12 && value.signs.every((sign) => SIGNS.has(sign))
    && Array.isArray(value?.harmonyPairs) && value.harmonyPairs.every(pair)
    && Array.isArray(value?.harmonyGroups) && value.harmonyGroups.every(group)
    && Array.isArray(value?.clashPairs) && value.clashPairs.every(pair)
    && Array.isArray(value?.harmPairs) && value.harmPairs.every(pair);
}
