import { useSyncExternalStore } from 'react';

/**
 * Efeitos sonoros sintetizados com Web Audio — sem arquivos externos.
 * O navegador só libera áudio após uma interação do usuário; o contexto
 * é criado/retomado no primeiro som tocado depois de um clique.
 */

type Wave = OscillatorType;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const KEY = 'kaizze.muted';
let muted = (() => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
})();
const listeners = new Set<() => void>();

/**
 * Contexto de áudio compartilhado por efeitos e música. Cada um tem seu
 * próprio liga/desliga; este acesso não depende de nenhum dos dois.
 */
export function audioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function audio(): AudioContext | null {
  return muted ? null : audioContext();
}

function tone(freq: number, opts: { to?: number; dur?: number; type?: Wave; gain?: number; delay?: number } = {}) {
  const ac = audio();
  if (!ac || !master) return;
  const { to, dur = 0.15, type = 'sine', gain = 0.12, delay = 0 } = opts;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function whoosh(opts: { dur?: number; from?: number; to?: number; gain?: number; delay?: number } = {}) {
  const ac = audio();
  if (!ac || !master) return;
  const { dur = 0.45, from = 300, to = 2400, gain = 0.09, delay = 0 } = opts;
  const t = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur);
}

export const sfx = {
  click: () => tone(560, { to: 420, dur: 0.05, type: 'triangle', gain: 0.05 }),
  select: () => tone(740, { to: 980, dur: 0.07, type: 'triangle', gain: 0.06 }),
  /** Virar a carta. */
  reveal: () => {
    whoosh({ dur: 0.35, from: 500, to: 3200, gain: 0.07 });
    tone(392, { to: 784, dur: 0.25, type: 'triangle', gain: 0.06, delay: 0.12 });
  },
  /** Troca de fase: varredura + impacto grave. */
  phase: () => {
    whoosh({ dur: 0.6, from: 200, to: 1800, gain: 0.08 });
    tone(110, { to: 55, dur: 0.6, type: 'sine', gain: 0.22, delay: 0.42 });
    tone(220, { to: 110, dur: 0.4, type: 'triangle', gain: 0.05, delay: 0.42 });
  },
  /** "Sua vez." */
  turn: () => {
    tone(660, { dur: 0.12, type: 'sine', gain: 0.1 });
    tone(990, { dur: 0.22, type: 'sine', gain: 0.1, delay: 0.11 });
  },
  vote: () => {
    tone(180, { to: 90, dur: 0.18, type: 'square', gain: 0.05 });
    tone(520, { dur: 0.08, type: 'triangle', gain: 0.05, delay: 0.05 });
  },
  /** Foco de luz na dupla da pergunta: varrida descendente + nota suave. */
  spotlight: () => {
    whoosh({ dur: 0.55, from: 2200, to: 380, gain: 0.045 });
    tone(196, { to: 294, dur: 0.42, type: 'sine', gain: 0.05, delay: 0.06 });
  },
  tick: () => tone(1250, { dur: 0.03, type: 'square', gain: 0.03 }),
  message: () => tone(880, { to: 1100, dur: 0.06, type: 'sine', gain: 0.04 }),
  /** Vitória: arpejo maior ascendente. */
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: 0.32, type: 'triangle', gain: 0.09, delay: i * 0.11 })),
  /** Derrota: descida menor. */
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, { dur: 0.38, type: 'sine', gain: 0.09, delay: i * 0.14 })),
};

export function setMuted(value: boolean) {
  muted = value;
  try {
    localStorage.setItem(KEY, value ? '1' : '0');
  } catch {
    /* armazenamento indisponível */
  }
  listeners.forEach((l) => l());
}

export function useMuted(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => muted,
  );
}
