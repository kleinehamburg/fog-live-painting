const clamp01 = (value) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

function autocorrelationPitch(samples, sampleRate) {
  const minLag = Math.floor(sampleRate / 1200);
  const maxLag = Math.min(
    Math.floor(sampleRate / 70),
    Math.max(1, samples.length - 2)
  );
  let bestLag = -1;
  let bestCorrelation = 0;

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let sum = 0;
    let energyA = 0;
    let energyB = 0;
    for (let index = 0; index < samples.length - lag; index += 4) {
      sum += samples[index] * samples[index + lag];
      energyA += samples[index] ** 2;
      energyB += samples[index + lag] ** 2;
    }
    const correlation = sum / Math.sqrt(energyA * energyB + 1e-9);
    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestLag = lag;
    }
  }

  return bestCorrelation > 0.35 && bestLag > 0 ? sampleRate / bestLag : 0;
}

export function analyzeAudioFrame({ timeDomain, frequencyDb, sampleRate, previousSpectrum }) {
  let sumSquares = 0;
  for (const sample of timeDomain) sumSquares += sample * sample;
  const rms = Math.sqrt(sumSquares / Math.max(1, timeDomain.length));
  const db = 20 * Math.log10(rms + 1e-9);
  const level = clamp01((db + 58) / 52);
  const voiced = level > 0.035;

  const magnitudes = new Float32Array(frequencyDb.length);
  let weighted = 0;
  let total = 0;

  for (let index = 1; index < frequencyDb.length; index += 1) {
    const amplitude = 10 ** (frequencyDb[index] / 20);
    magnitudes[index] = amplitude;
    const frequency = index * sampleRate / (frequencyDb.length * 2);
    weighted += frequency * amplitude;
    total += amplitude;
  }

  const centroidHz = total > 0 ? weighted / total : 0;
  const centroid = clamp01(Math.log1p(centroidHz / 80) / Math.log1p(8000 / 80));

  let flux = 0;
  if (previousSpectrum) {
    let positiveChange = 0;
    let denominator = 0;
    for (let index = 1; index < magnitudes.length; index += 1) {
      const change = Math.max(0, magnitudes[index] - previousSpectrum[index]);
      positiveChange += change;
      denominator += magnitudes[index] + previousSpectrum[index];
    }
    flux = clamp01(positiveChange / (denominator + 1e-9) * 2.2);
  }

  const frequency = autocorrelationPitch(timeDomain, sampleRate);
  const pitch = frequency > 0
    ? clamp01(Math.log(frequency / 70) / Math.log(1200 / 70))
    : 0;

  return {
    feature: { level, pitch, centroid, flux, voiced },
    spectrum: magnitudes
  };
}

function smooth(previous, next) {
  if (!previous) return next;
  const mix = (before, after, amount) => before + (after - before) * amount;
  const level = mix(previous.level, next.level, 0.38);
  return {
    level,
    pitch: mix(previous.pitch, next.pitch, 0.26),
    centroid: mix(previous.centroid, next.centroid, 0.22),
    flux: mix(previous.flux, next.flux, 0.5),
    voiced: next.voiced || level > 0.05
  };
}

export function createAudioAnalyzer({ onFeature, onError = () => {} } = {}) {
  let stream = null;
  let context = null;
  let source = null;
  let analyser = null;
  let silentGain = null;
  let frameId = null;
  let previousSpectrum = null;
  let previousFeature = null;
  let lastEmit = 0;
  let running = false;
  let starting = null;
  let generation = 0;
  let timeDomain = null;
  let frequencyDb = null;

  function stop() {
    generation += 1;
    running = false;
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    try { source?.disconnect(); } catch {}
    try { analyser?.disconnect(); } catch {}
    try { silentGain?.disconnect(); } catch {}
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
    }
    if (context && context.state !== 'closed') context.close().catch(() => {});
    stream = null;
    context = null;
    source = null;
    analyser = null;
    silentGain = null;
    timeDomain = null;
    frequencyDb = null;
    previousSpectrum = null;
    previousFeature = null;
    starting = null;
  }

  function frame(now) {
    if (!running || !analyser) return;
    frameId = requestAnimationFrame(frame);
    if (now - lastEmit < 80) return;
    lastEmit = now;

    analyser.getFloatTimeDomainData(timeDomain);
    analyser.getFloatFrequencyData(frequencyDb);
    let result;
    try {
      result = analyzeAudioFrame({
        timeDomain,
        frequencyDb,
        sampleRate: context.sampleRate,
        previousSpectrum
      });
    } catch (error) {
      onError(error);
      return;
    }
    previousSpectrum = result.spectrum;
    previousFeature = smooth(previousFeature, result.feature);
    onFeature(previousFeature, result.spectrum);
  }

  async function start() {
    if (running) return;
    if (starting) return starting;

    const runGeneration = ++generation;
    starting = (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw Object.assign(new Error('此浏览器不支持麦克风采集'), { name: 'NotSupportedError' });
      }

      const pendingStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 1
        },
        video: false
      });
      if (runGeneration !== generation) {
        for (const track of pendingStream.getTracks()) track.stop();
        return;
      }
      stream = pendingStream;

      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('此浏览器不支持 Web Audio API');
      context = new AudioContextClass();
      if (context.state === 'suspended') await context.resume();

      source = context.createMediaStreamSource(stream);
      analyser = context.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.55;
      analyser.minDecibels = -100;
      analyser.maxDecibels = -10;
      silentGain = context.createGain();
      silentGain.gain.value = 0;
      source.connect(analyser);
      analyser.connect(silentGain);
      silentGain.connect(context.destination);

      timeDomain = new Float32Array(analyser.fftSize);
      frequencyDb = new Float32Array(analyser.frequencyBinCount);
      previousSpectrum = null;
      previousFeature = null;
      lastEmit = 0;
      running = true;
      frameId = requestAnimationFrame(frame);
    })();

    try {
      await starting;
    } catch (error) {
      stop();
      throw error;
    } finally {
      starting = null;
    }
  }

  return { start, stop };
}
