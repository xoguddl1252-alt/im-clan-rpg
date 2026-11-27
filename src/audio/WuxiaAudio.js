// Pentatonic Eastern Wuxia BGM & Filtered Combat SFX
export class WuxiaAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25]; // C D E G A C
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  startBgm() {
    if (this.bgmTimer || !this.ctx) return;
    let step = 0;
    const pattern = [0, 2, 4, 3, 2, 1, 0, 4];
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const freq = this.scale[pattern[step % pattern.length]];
      this.playPluck(freq, 0.55, 0.045);
      step += 1;
    }, 620);
  }

  playPluck(freq, dur = 0.4, vol = 0.05) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur);
  }

  playSlash() {
    this.playPluck(380, 0.12, 0.08);
  }
}
