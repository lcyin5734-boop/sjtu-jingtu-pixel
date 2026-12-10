// A small filtered chip synth. Oscillators live for one note and share one output bus.
const MASTER_LEVEL = 0.08;
let context;
let output;
let lowpass;
let lastFootstep = -1;
let alternateFoot = false;
const voices = new Set();

function unlock() {
  if (!sfx.enabled || typeof window === 'undefined') return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!context || context.state === 'closed') {
    try {
      context = new Audio();
      lowpass = context.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 2500;
      lowpass.Q.value = 0.45;
      output = context.createGain();
      output.gain.value = MASTER_LEVEL;
      lowpass.connect(output);
      output.connect(context.destination);
      lastFootstep = -1;
    } catch {
      context = undefined;
      return;
    }
  }
  if (context.state === 'suspended' || context.state === 'interrupted') {
    context.resume().catch(() => {});
  }
}

function onGesture(event) {
  if (event.isTrusted && !event.repeat) unlock();
}

function canPlay() {
  if (!sfx.enabled) return false;
  if (context?.state === 'running') return true;
  if (globalThis.navigator?.userActivation?.isActive) unlock();
  return context?.state === 'running';
}

// endHz controls a continuous pitch bend. Every onset and release is ramped
// so even the short square-wave accents end at silence without a click.
function note(wave, hz, offset, length, level, endHz = hz) {
  const start = context.currentTime + 0.003 + offset;
  const end = start + length;
  const osc = context.createOscillator();
  const env = context.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(hz, start);
  if (endHz !== hz) osc.frequency.exponentialRampToValueAtTime(endHz, end);
  env.gain.setValueAtTime(0.0001, start);
  env.gain.linearRampToValueAtTime(level, start + Math.min(0.008, length / 4));
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(env);
  env.connect(lowpass);
  voices.add(osc);
  osc.onended = () => {
    voices.delete(osc);
    osc.disconnect();
    env.disconnect();
  };
  osc.start(start);
  osc.stop(end + 0.004);
}

export const sfx = {
  enabled: true,

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (!this.enabled) {
      if (!context || context.state === 'closed') return;
      const now = context.currentTime;
      output.gain.cancelScheduledValues(now);
      output.gain.setTargetAtTime(0, now, 0.003);
      for (const osc of voices) osc.stop(now + 0.02);
      return;
    }
    if (globalThis.navigator?.userActivation?.isActive) unlock();
    if (output && context?.state !== 'closed') {
      output.gain.setTargetAtTime(MASTER_LEVEL, context.currentTime, 0.004);
    }
  },

  playJump() {
    if (!canPlay()) return;
    note('triangle', 207.65, 0, 0.14, 0.85, 622.25);
    note('square', 415.3, 0.018, 0.073, 0.13, 698.46);
  },

  playCoin() {
    if (!canPlay()) return;
    note('square', 987.77, 0, 0.052, 0.20);
    note('triangle', 1479.98, 0.043, 0.20, 0.72);
    note('sine', 1975.53, 0.052, 0.12, 0.20);
  },

  playPipe() {
    if (!canPlay()) return;
    [392, 311.13, 233.08, 174.61].forEach((hz, i) => {
      note('triangle', hz, i * 0.041, 0.084, 0.7, hz * 0.72);
      note('square', hz * 2, i * 0.041, 0.046, 0.11, hz * 1.44);
    });
  },

  playStep() {
    if (!canPlay() || context.currentTime - lastFootstep < 0.075) return;
    lastFootstep = context.currentTime;
    alternateFoot = !alternateFoot;
    note('triangle', alternateFoot ? 154 : 136, 0, 0.047, 0.43, 67);
    note('square', alternateFoot ? 310 : 260, 0.001, 0.015, 0.05, 170);
  },

  playInteract() {
    if (!canPlay()) return;
    note('triangle', 523.25, 0, 0.10, 0.74);
    note('square', 659.25, 0.053, 0.078, 0.17);
    note('triangle', 880, 0.106, 0.18, 0.72);
  },

  playOpenModal() {
    if (!canPlay()) return;
    note('triangle', 349.23, 0, 0.09, 0.58);
    note('triangle', 523.25, 0.045, 0.13, 0.68);
    note('sine', 698.46, 0.088, 0.16, 0.42);
  },

  playCloseModal() {
    if (!canPlay()) return;
    note('triangle', 523.25, 0, 0.09, 0.58);
    note('triangle', 392, 0.043, 0.10, 0.62);
    note('sine', 261.63, 0.085, 0.13, 0.48);
  },

  playClick() {
    if (!canPlay()) return;
    note('square', 698.46, 0, 0.033, 0.135);
    note('triangle', 1046.50, 0.011, 0.055, 0.45);
  },
};

// Capture also works when a HUD control consumes the event during bubbling.
// pointerup covers touch UAs that grant activation only on release.
if (typeof window !== 'undefined') {
  for (const event of ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click']) {
    window.addEventListener(event, onGesture, { capture: true, passive: true });
  }
}
