import { hashString } from './deterministic.js';

export function motionKeywords(snapshot) {
  const matched = snapshot?.reasoning?.matchedTerms || [];
  const titleWords = String(snapshot?.article?.title || '').split(/\s+/).filter((word) => word.length > 3);
  const base = [...matched, snapshot?.theme?.label || 'China city', ...titleWords.slice(0, 4)];
  return [...new Set(base.map((value) => String(value).trim()).filter(Boolean))];
}

export function createMotionProfile(keywords, seed) {
  const list = keywords.length ? keywords : ['China city'];
  return list.map((keyword, index) => {
    const hash = hashString(`${seed}:${keyword}:${index}`);
    return {
      keyword,
      phase: (hash % 6283) / 1000,
      pointSpeed: 0.32 + ((hash >>> 5) % 70) / 100,
      lineSpeed: 0.18 + ((hash >>> 9) % 50) / 100,
      planeSpeed: 0.08 + ((hash >>> 13) % 35) / 100,
      pointAmplitude: 1.5 + ((hash >>> 17) % 45) / 10,
      lineAmplitude: 0.018 + ((hash >>> 21) % 28) / 1000,
      planeAmplitude: 0.008 + ((hash >>> 25) % 20) / 1000
    };
  });
}

export function motionAt(profile, index, time, reducedMotion = false) {
  const item = profile[index % profile.length];
  if (reducedMotion) {
    return { ...item, point: 0, line: 0, plane: 0 };
  }
  return {
    ...item,
    point: Math.sin(time * item.pointSpeed + item.phase) * item.pointAmplitude,
    line: Math.sin(time * item.lineSpeed + item.phase * 0.7) * item.lineAmplitude,
    plane: Math.sin(time * item.planeSpeed + item.phase * 1.3) * item.planeAmplitude
  };
}
