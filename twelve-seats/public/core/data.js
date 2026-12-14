import { calculateBirthSign, calculateTermSign } from './zodiac.js';

export async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`DATA_LOAD_FAILED:${path}`);
  return response.json();
}

export function enrichLeader(raw) {
  const birth = calculateBirthSign(raw.birthDate);
  const term = calculateTermSign(raw.startDate);
  return {
    ...raw,
    birthSign: birth.primary,
    alternateBirthSign: birth.alternate,
    birthSignConfidence: birth.confidence,
    termSign: term.sign
  };
}

export function sortLeaders(leaders) {
  return [...leaders].sort((a, b) => a.startDate.localeCompare(b.startDate));
}
