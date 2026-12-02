class GalagaSound {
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

  playTone(freq, endFreq, type = 'square', duration = 0.1, volume = 0.1) {
    if (this.muted) return;
    this.init();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  shoot() {
    this.playTone(980, 280, 'square', 0.09, 0.08);
  }

  enemyHit() {
    this.playTone(320, 140, 'triangle', 0.08, 0.12);
  }

  explosion() {
    this.playTone(180, 40, 'sawtooth', 0.24, 0.16);
  }

  playerHit() {
    this.playTone(220, 35, 'sawtooth', 0.45, 0.2);
  }

  powerUp() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, null, 'sine', 0.12, 0.14), idx * 55);
    });
  }

  stageClear() {
    [440, 554, 659, 880].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, null, 'triangle', 0.16, 0.14), idx * 90);
    });
  }
}

export const sound = new GalagaSound();
