class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, type = 'sine', duration = 0.08, volume = 0.12) {
    if (this.muted) return;
    this.init();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  move() {
    this.playTone(260, 'triangle', 0.05, 0.08);
  }

  rotate() {
    this.playTone(440, 'sine', 0.07, 0.1);
  }

  drop() {
    this.playTone(150, 'sawtooth', 0.1, 0.14);
  }

  hold() {
    this.playTone(340, 'sine', 0.08, 0.1);
  }

  clear(lines) {
    const baseFreqs = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < lines; i++) {
      setTimeout(() => {
        this.playTone(baseFreqs[i] || 1046.5, 'triangle', 0.18, 0.15);
      }, i * 65);
    }
  }

  gameOver() {
    const notes = [330, 293, 261, 196];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 'sawtooth', 0.25, 0.14);
      }, idx * 140);
    });
  }
}

export const sound = new SoundEngine();
