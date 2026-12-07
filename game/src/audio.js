export class MatchAudio {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  unlock() {
    if (!this.context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.context = new AudioCtor();
    }
    if (this.context?.state === 'suspended') this.context.resume();
  }

  tone(frequency, duration = 0.09, type = 'sine', gain = 0.045, slide = 0) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const volume = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, frequency + slide), now + duration);
    volume.gain.setValueAtTime(gain, now);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(volume).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  noise(duration = 0.35, gain = 0.05, frequency = 900) {
    if (!this.context || this.muted) return;
    const sampleRate = this.context.sampleRate;
    const buffer = this.context.createBuffer(1, sampleRate * duration, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const volume = this.context.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    volume.gain.value = gain;
    source.connect(filter).connect(volume).connect(this.context.destination);
    source.start();
  }

  kick(power = 0.5) { this.tone(95 + power * 55, 0.08, 'triangle', 0.07, -45); }
  pass() { this.tone(180, 0.055, 'triangle', 0.035, -70); }
  tackle() { this.noise(0.12, 0.035, 520); }
  whistle(long = false) {
    this.tone(2350, long ? 0.55 : 0.18, 'square', 0.018);
    if (long) setTimeout(() => this.tone(2350, 0.35, 'square', 0.016), 180);
  }
  goal() {
    this.noise(1.15, 0.075, 1250);
    [523, 659, 784, 1047].forEach((note, index) => {
      setTimeout(() => this.tone(note, 0.22, 'triangle', 0.045), index * 105);
    });
  }
}
