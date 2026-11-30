// Synthesized sound effects with WebAudio: every sound is built from oscillators and noise
// at run time, so the game ships no audio files and makes no network requests. The context
// is created lazily on the first user gesture, as browsers require.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  /** Create the AudioContext on first use (must follow a user gesture). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone({ freq = 440, end = null, type = 'square', seconds = 0.12, volume = 0.3, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (end !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise({ seconds = 0.15, volume = 0.3, lowpass = 1200, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t0);
  }

  swing() { this.noise({ seconds: 0.09, volume: 0.12, lowpass: 2400 }); }
  hitLight() { this.tone({ freq: 220, end: 70, type: 'triangle', seconds: 0.1, volume: 0.35 }); this.noise({ seconds: 0.07, volume: 0.18, lowpass: 1800 }); }
  hitHeavy() { this.tone({ freq: 150, end: 45, type: 'triangle', seconds: 0.18, volume: 0.5 }); this.noise({ seconds: 0.14, volume: 0.3, lowpass: 1100 }); }
  block() { this.tone({ freq: 520, end: 380, type: 'square', seconds: 0.07, volume: 0.16 }); }
  whiffSpecial() { this.tone({ freq: 300, end: 900, type: 'sawtooth', seconds: 0.22, volume: 0.12 }); }
  slam() { this.tone({ freq: 90, end: 32, type: 'sine', seconds: 0.35, volume: 0.6 }); this.noise({ seconds: 0.3, volume: 0.35, lowpass: 500 }); }
  jump() { this.tone({ freq: 280, end: 520, type: 'sine', seconds: 0.12, volume: 0.1 }); }
  ko() {
    this.tone({ freq: 660, type: 'square', seconds: 0.14, volume: 0.3 });
    this.tone({ freq: 440, type: 'square', seconds: 0.14, volume: 0.3, delay: 0.13 });
    this.tone({ freq: 220, end: 110, type: 'square', seconds: 0.34, volume: 0.35, delay: 0.26 });
  }
  roundCall() { this.tone({ freq: 392, type: 'square', seconds: 0.12, volume: 0.22 }); this.tone({ freq: 587, type: 'square', seconds: 0.18, volume: 0.22, delay: 0.12 }); }
  select() { this.tone({ freq: 740, end: 990, type: 'square', seconds: 0.08, volume: 0.18 }); }
}
