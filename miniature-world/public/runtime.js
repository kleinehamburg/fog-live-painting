export function createMirrorRuntimeContract() {
  let phase = 'ready';
  return {
    phase: () => phase,
    activateDissolve() {
      if (phase !== 'ready') return false;
      phase = 'dissolving';
      return true;
    },
    finishDissolve() {
      phase = 'ready';
    },
    beginReinterpretation() {
      phase = 'reinterpreting';
    },
    finishReinterpretation() {
      phase = 'ready';
    }
  };
}
