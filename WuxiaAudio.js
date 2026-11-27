// Singleton Eastern Wuxia Synthesizer & Korean Narration Voice Helper
class WuxiaAudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.voiceEnabled = true;
    this.bgmTimer = null;
    // Calm D-minor / Eastern pentatonic frequencies (D4, F4, G4, A4, C5, D5)
    this.scale = [293.66, 349.23, 392.00, 440.00, 523.25, 587.33];
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  startBgm() {
    this.init();
    if (this.bgmTimer || !this.ctx) return; // Strictly singleton: never double-play!
    let step = 0;
    const melody = [0, 3, 2, 4, 3, 1, 0, -1, 0, 2, 3, 5, 4, 3, 2, -1];
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = melody[step % melody.length];
      if (idx >= 0) {
        this.playPluck(this.scale[idx], 1.1, 0.028);
      }
      if (step % 4 === 0) {
        this.playDrum(72, 0.25, 0.035);
      }
      step += 1;
    }, 520);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && window.speechSynthesis) window.speechSynthesis.cancel();
    return this.muted;
  }

  speakNarration(text) {
    if (this.muted || !this.voiceEnabled || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.replace(/["“”]/g, ''));
      utter.lang = 'ko-KR';
      utter.rate = 0.96;
      utter.pitch = 0.92;
      window.speechSynthesis.speak(utter);
    } catch (e) {}
  }

  stopNarration() {
    try { window.speechSynthesis?.cancel(); } catch (e) {}
  }

  playPluck(freq, dur = 0.7, vol = 0.03) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(filter); osc2.connect(filter);
    filter.connect(gain); gain.connect(this.ctx.destination);
    osc.start(now); osc2.start(now);
    osc.stop(now + dur); osc2.stop(now + dur);
  }

  playDrum(freq = 85, dur = 0.22, vol = 0.04) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.4, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur);
  }

  playSlash() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + 0.14);
  }

  playHit() {
    this.playDrum(110, 0.14, 0.075);
  }

  playBreakthrough() {
    [440, 523.25, 659.25, 880].forEach((f, i) => {
      setTimeout(() => this.playPluck(f, 0.65, 0.05), i * 90);
    });
  }
}

export const WuxiaAudio = new WuxiaAudioManager();
