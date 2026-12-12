// audio.js — every sound is synthesised with WebAudio: gamelan-tinged
// pentatonic plucks for music, soft steps, and bright tool stings.
// No audio files, so the game loads nothing over the network.

export function makeAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let noteIndex = 0;
  const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C D E G A C

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type = "sine", gain = 0.12, when = 0) {
    if (muted || !ensure()) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function noise(seconds, gain = 0.08, freq = 900) {
    if (muted || !ensure()) return;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    step() { noise(0.05, 0.025, 500); },
    bump() { tone(120, 0.09, "triangle", 0.08); },
    cut() { noise(0.14, 0.14, 2600); tone(1180, 0.12, "square", 0.05, 0.02); },
    dye() { noise(0.35, 0.10, 700); tone(392, 0.3, "sine", 0.09); tone(587, 0.35, "sine", 0.08, 0.08); },
    rewind() { tone(880, 0.16, "sine", 0.09); tone(659, 0.16, "sine", 0.09, 0.09); tone(523, 0.22, "sine", 0.09, 0.18); },
    key() { [659, 880, 1046, 1318].forEach((f, i) => tone(f, 0.22, "triangle", 0.11, i * 0.08)); },
    pot() { tone(740, 0.14, "triangle", 0.10); tone(988, 0.18, "triangle", 0.09, 0.07); },
    locked() { tone(196, 0.18, "square", 0.07); tone(185, 0.22, "square", 0.07, 0.12); },
    caught() { tone(220, 0.25, "sawtooth", 0.10); tone(147, 0.35, "sawtooth", 0.10, 0.12); noise(0.2, 0.08, 400); },
    finish() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, "triangle", 0.12, i * 0.11)); },
    startMusic() {
      if (musicTimer || muted) return;
      const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 3, 4, 2, 1, 2, 0];
      musicTimer = setInterval(() => {
        if (muted) return;
        tone(scale[pattern[noteIndex % pattern.length]], 0.55, "triangle", 0.035);
        if (noteIndex % 8 === 0) tone(130.81, 1.4, "sine", 0.05);
        noteIndex += 1;
      }, 430);
    },
  };
}
