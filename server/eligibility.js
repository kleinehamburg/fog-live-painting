export const DAY_MS = 24 * 60 * 60 * 1000;

export function createEligibility({ store, cooldownMs = DAY_MS, maxIpHits = 3 }) {
  return {
    check({ deviceHash, ipHash, now }) {
      const since = now - cooldownMs;
      const device = store.latestDeviceParticipant(deviceHash, since);
      if (device && device.cooldownUntil > now) {
        return {
          eligible: false,
          reason: 'device-cooldown',
          retryAt: device.cooldownUntil
        };
      }

      if (store.countIpJoinsSince(ipHash, since) >= maxIpHits) {
        return {
          eligible: false,
          reason: 'ip-limit',
          retryAt: now + cooldownMs
        };
      }

      return { eligible: true };
    }
  };
}
