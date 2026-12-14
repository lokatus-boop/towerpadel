// Sonidos sintetizados con WebAudio: sin ficheros externos.
import { save } from './save';

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (!save.sound) return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

let lastPock = 0;

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0): void {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  unlock(): void {
    ac();
  },
  pock(): void {
    const now = performance.now();
    if (now - lastPock < 45) return;
    lastPock = now;
    tone(700 + Math.random() * 300, 0.06, 'triangle', 0.08, -300);
  },
  hit(): void {
    tone(220, 0.05, 'square', 0.025, -100);
  },
  pop(): void {
    tone(500, 0.09, 'sine', 0.06, 500);
  },
  coin(): void {
    tone(1200, 0.06, 'square', 0.03);
    tone(1600, 0.08, 'square', 0.03, 0, 0.06);
  },
  build(): void {
    tone(300, 0.08, 'triangle', 0.08, 200);
    tone(600, 0.1, 'triangle', 0.06, 200, 0.07);
  },
  glass(): void {
    tone(140, 0.25, 'sawtooth', 0.07, -80);
    tone(1800, 0.12, 'sine', 0.03, -900);
  },
  whistle(): void {
    tone(2100, 0.18, 'sine', 0.05, 80);
    tone(2100, 0.3, 'sine', 0.05, -60, 0.22);
  },
  win(): void {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.08, 0, i * 0.13));
  },
  lose(): void {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.05, 0, i * 0.18));
  },
  click(): void {
    tone(900, 0.04, 'square', 0.03);
  }
};
