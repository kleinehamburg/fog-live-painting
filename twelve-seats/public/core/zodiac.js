export const SIGNS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
const HARMONY_PAIRS = [['rat', 'ox'], ['tiger', 'pig'], ['rabbit', 'dog'], ['dragon', 'rooster'], ['snake', 'monkey'], ['horse', 'goat']];
const HARMONY_GROUPS = [['rat', 'dragon', 'monkey'], ['ox', 'snake', 'rooster'], ['tiger', 'horse', 'dog'], ['rabbit', 'goat', 'pig']];
const CLASH_PAIRS = [['rat', 'horse'], ['ox', 'goat'], ['tiger', 'monkey'], ['rabbit', 'rooster'], ['dragon', 'dog'], ['snake', 'pig']];
const HARM_PAIRS = [['rat', 'goat'], ['ox', 'horse'], ['tiger', 'snake'], ['rabbit', 'dragon'], ['monkey', 'pig'], ['rooster', 'dog']];
const pairKey = (a, b) => [a, b].sort().join(':');
const harmonyKeys = new Set(HARMONY_PAIRS.map(([a, b]) => pairKey(a, b)));
const conflictKeys = new Set([...CLASH_PAIRS, ...HARM_PAIRS].map(([a, b]) => pairKey(a, b)));
for (const group of HARMONY_GROUPS) {
  for (let left = 0; left < group.length; left += 1) {
    for (let right = left + 1; right < group.length; right += 1) harmonyKeys.add(pairKey(group[left], group[right]));
  }
}

export function signFromYear(year) {
  return SIGNS[((year - 4) % 12 + 12) % 12];
}

function chineseYear(date) {
  const parts = new Intl.DateTimeFormat('en-u-ca-chinese', { year: 'numeric' }).formatToParts(date);
  const relatedYear = parts.find((part) => part.type === 'relatedYear')?.value;
  if (!relatedYear) throw new Error('CHINESE_CALENDAR_UNAVAILABLE');
  return Number(relatedYear);
}

export function calculateBirthSign(birthDate) {
  const date = new Date(`${birthDate}T12:00:00Z`);
  const lunarYear = chineseYear(date);
  const gregorianYear = date.getUTCFullYear();
  const primary = signFromYear(lunarYear);
  if (lunarYear === gregorianYear) return { primary, alternate: null, confidence: 'high', convention: 'lunar-new-year' };
  return { primary, alternate: signFromYear(gregorianYear), confidence: 'boundary', convention: 'lunar-new-year' };
}

export function calculateTermSign(startDate) {
  const year = new Date(`${startDate}T12:00:00Z`).getUTCFullYear();
  return { sign: signFromYear(year), convention: 'gregorian-year' };
}

export function getRelation(a, b) {
  if (a === b) return 'mixed';
  const key = pairKey(a, b);
  const harmony = harmonyKeys.has(key);
  const conflict = conflictKeys.has(key);
  if (harmony && conflict) return 'mixed';
  if (harmony) return 'harmony';
  if (conflict) return 'clash';
  return 'neutral';
}
