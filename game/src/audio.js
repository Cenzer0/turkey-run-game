// Synthesised sound: no audio files, everything is an oscillator through WebAudio.
// The context is created on the first user gesture (browsers block audio before that),
// and M toggles mute. A cheerful little banjo-ish loop runs while playing.
export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = 0;
  let musicStep = 0;

  // A bouncy pentatonic line, one note per step, looped.
  const MELODY = [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 659, 523, 392, 523];
  const STEP_MS = 190;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, seconds, type, volume, when = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function startMusic() {
    if (musicTimer) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const note = MELODY[musicStep % MELODY.length];
      musicStep += 1;
      tone(note, 0.22, 'triangle', 0.05);
      if (musicStep % 4 === 1) tone(note / 2, 0.3, 'sine', 0.06);
    }, STEP_MS);
  }

  function stopMusic() {
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = 0;
    }
  }

  return {
    /** Call on the first gesture so the context may start. */
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') void ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(320, 0.16, 'square', 0.06);
      tone(520, 0.14, 'square', 0.05, 0.05);
    },
    corn() {
      tone(880, 0.1, 'sine', 0.08);
      tone(1318, 0.14, 'sine', 0.07, 0.06);
    },
    feather() {
      tone(1046, 0.12, 'sine', 0.08);
      tone(1568, 0.2, 'sine', 0.07, 0.08);
    },
    hit() {
      tone(140, 0.25, 'sawtooth', 0.12);
      tone(90, 0.3, 'sawtooth', 0.1, 0.05);
    },
    gobble() {
      // Three quick descending clucks: the turkey's war cry.
      for (let i = 0; i < 3; i += 1) {
        tone(300 - i * 40, 0.09, 'square', 0.07, i * 0.09);
      }
    },
    win() {
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.3, 'triangle', 0.09, i * 0.12));
    },
    startMusic,
    stopMusic,
  };
}
