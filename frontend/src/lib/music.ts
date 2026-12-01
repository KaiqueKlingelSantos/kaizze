import { useSyncExternalStore } from 'react';
import { audioContext } from '@/lib/sfx';

/*
 * Trilha sonora gerada em tempo real (Web Audio): sem arquivos, sem
 * downloads. Cada fase tem a sua faixa; as trocas são em crossfade.
 * Agendamento com "lookahead": a cada 25 ms marcamos as notas dos
 * próximos ~120 ms no relógio do áudio, que é preciso mesmo se a página
 * estiver ocupada.
 */

export type Track = 'lobby' | 'reveal' | 'investigation' | 'voting' | 'tension';

interface Prefs {
  enabled: boolean;
  /** 0–1 */
  volume: number;
}

const KEY = 'kaizze.music';
const listeners = new Set<() => void>();
let prefs: Prefs | null = null;

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Prefs>;
      return { enabled: !!p.enabled, volume: Math.min(1, Math.max(0, Number(p.volume ?? 0.5))) };
    }
  } catch {
    /* armazenamento indisponível */
  }
  // Padrão: ligada, mas não em aparelhos modestos nem para quem silenciou os efeitos.
  let sfxMuted = false;
  try {
    sfxMuted = localStorage.getItem('kaizze.muted') === '1';
  } catch {
    /* ignore */
  }
  return { enabled: !document.documentElement.classList.contains('kz-lite') && !sfxMuted, volume: 0.5 };
}

function getPrefs(): Prefs {
  prefs ??= loadPrefs();
  return prefs;
}

function savePrefs(next: Prefs) {
  prefs = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

// ───────────────────────── Síntese ─────────────────────────

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)]!;

class Voices {
  constructor(
    private ac: AudioContext,
    private out: AudioNode,
    private noise: AudioBuffer,
  ) {}

  /** Acordes sustentados: serras desafinadas atrás de um filtro escuro. */
  pad(t: number, notes: number[], dur: number, cutoff = 800, gain = 0.018) {
    const f = this.ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    f.Q.value = 0.5;
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.9, dur * 0.3));
    g.gain.setValueAtTime(gain, t + dur * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.1);
    f.connect(g).connect(this.out);
    for (const n of notes) {
      for (const detune of [-7, 7]) {
        const o = this.ac.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = midi(n);
        o.detune.value = detune;
        o.connect(f);
        o.start(t);
        o.stop(t + dur + 1.2);
      }
    }
  }

  /** Baixo arredondado: triângulo + sub senoidal, ataque curto. */
  bass(t: number, n: number, dur: number, gain = 0.1) {
    const f = this.ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 520;
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(gain * 0.45, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    f.connect(g).connect(this.out);
    for (const [type, mult] of [['triangle', 1], ['sine', 0.5]] as const) {
      const o = this.ac.createOscillator();
      o.type = type;
      o.frequency.value = midi(n) * mult;
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  /** Nota dedilhada, timbre de piano elétrico. */
  pluck(t: number, n: number, gain = 0.03, decay = 0.9) {
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    g.connect(this.out);
    for (const [mult, level] of [[1, 1], [2, 0.32], [3, 0.08]] as const) {
      const o = this.ac.createOscillator();
      const og = this.ac.createGain();
      o.type = 'sine';
      o.frequency.value = midi(n) * mult;
      og.gain.value = level;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + decay + 0.05);
    }
  }

  /** Sino: parciais inarmônicos com cauda longa. */
  bell(t: number, n: number, gain = 0.02) {
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    g.connect(this.out);
    for (const [mult, level] of [[1, 1], [2.76, 0.22], [5.4, 0.06]] as const) {
      const o = this.ac.createOscillator();
      const og = this.ac.createGain();
      o.type = 'sine';
      o.frequency.value = midi(n) * mult;
      og.gain.value = level;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + 2.7);
    }
  }

  private noiseBurst(t: number, type: BiquadFilterType, freq: number, gain: number, len: number, q = 0.7) {
    const src = this.ac.createBufferSource();
    src.buffer = this.noise;
    const f = this.ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(this.out);
    src.start(t, Math.random() * 0.8, len + 0.02);
  }

  hat(t: number, gain = 0.01) {
    this.noiseBurst(t, 'highpass', 7200, gain, 0.045);
  }

  shaker(t: number, gain = 0.008) {
    this.noiseBurst(t, 'bandpass', 5600, gain, 0.08, 1.4);
  }

  /** Tique-taque de relógio (detetive). */
  tick(t: number, high: boolean, gain = 0.007) {
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = 'square';
    o.frequency.value = high ? 2600 : 2100;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + 0.03);
  }

  /** Batida grave (coração na votação). */
  kick(t: number, gain = 0.22) {
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + 0.34);
  }
}

// ───────────────────────── Composições ─────────────────────────

interface TrackDef {
  bpm: number;
  /** Chamado a cada semicolcheia (16 por compasso). */
  step: (s: number, t: number, v: Voices, spb: number) => void;
}

const TRACKS: Record<Track, TrackDef> = {
  /** Sala de espera: lounge em dó, ii–V jazzístico. */
  lobby: {
    bpm: 80,
    step(s, t, v, spb) {
      const chords = [
        { bass: 36, pad: [64, 67, 71, 74] }, // Cmaj9
        { bass: 45, pad: [60, 64, 67, 71] }, // Am9
        { bass: 38, pad: [65, 69, 72, 76] }, // Dm9
        { bass: 43, pad: [65, 69, 71, 76] }, // G13
      ];
      const pos = s % 16;
      const c = chords[Math.floor(s / 16) % chords.length]!;
      if (pos === 0) {
        v.pad(t, c.pad, spb * 16, 900, 0.016);
        v.bass(t, c.bass, spb * 7, 0.1);
      }
      if (pos === 8) v.bass(t, c.bass + (Math.random() < 0.5 ? 7 : 12), spb * 6, 0.075);
      if ([3, 6, 11, 14].includes(pos) && Math.random() < 0.45) v.pluck(t, pick(c.pad) + 12, 0.02, 1.1);
      if (pos % 4 === 2) v.shaker(t, 0.007);
    },
  },

  /** Revelação: mistério sem pulso, sinos esparsos. */
  reveal: {
    bpm: 66,
    step(s, t, v, spb) {
      const chords = [
        { bass: 38, pad: [57, 62, 64, 65] }, // Dm(add9)
        { bass: 34, pad: [58, 62, 65, 69] }, // B♭maj7
      ];
      const pos = s % 16;
      const c = chords[Math.floor(s / 16) % chords.length]!;
      if (pos === 0) {
        v.pad(t, c.pad, spb * 16, 650, 0.02);
        v.bass(t, c.bass, spb * 15, 0.06);
      }
      if ((pos === 4 || pos === 10) && Math.random() < 0.45) v.bell(t, pick([74, 77, 81, 76]), 0.016);
    },
  },

  /** Investigação: noir em lá menor, baixo pulsante e relógio. */
  investigation: {
    bpm: 92,
    step(s, t, v, spb) {
      const chords = [
        { bass: 45, pad: [60, 64, 69, 71] }, // Am(add9)
        { bass: 41, pad: [60, 64, 65, 69] }, // Fmaj7
        { bass: 38, pad: [60, 62, 65, 69] }, // Dm7
        { bass: 40, pad: [62, 64, 69, 71] }, // E7sus4 → E7
      ];
      const bar = Math.floor(s / 16) % chords.length;
      const pos = s % 16;
      const c = chords[bar]!;
      if (pos === 0) v.pad(t, c.pad, bar === 3 ? spb * 8 : spb * 16, 640, 0.013);
      if (bar === 3 && pos === 8) v.pad(t, [62, 64, 68, 71], spb * 8, 700, 0.013);
      if (pos % 2 === 0) v.bass(t, c.bass + (pos === 6 || pos === 14 ? 12 : 0), spb * 1.7, pos === 0 ? 0.11 : 0.07);
      if (pos % 4 === 0) v.tick(t, (pos / 4) % 2 === 0);
      if (pos % 4 === 2) v.hat(t, 0.008);
      if (bar % 2 === 0 && [0, 3, 7].includes(pos) && Math.random() < 0.5) v.bell(t, pick([81, 84, 88, 79, 86]), 0.014);
    },
  },

  /** Votação: batida de coração e ostinato mi–fá (frígio). */
  voting: {
    bpm: 112,
    step: (s, t, v, spb) => tensionStep(s, t, v, spb, 0),
  },

  /** Última chance: a mesma tensão, mais rápida e mais aguda. */
  tension: {
    bpm: 132,
    step: (s, t, v, spb) => tensionStep(s, t, v, spb, 12),
  },
};

function tensionStep(s: number, t: number, v: Voices, spb: number, octave: number) {
  const chords = [
    { bass: 40, pad: [59, 64, 67, 71] }, // Em
    { bass: 40, pad: [59, 64, 67, 71] }, // Em
    { bass: 41, pad: [60, 65, 69, 72] }, // F
    { bass: 40, pad: [59, 64, 67, 71] }, // Em
  ];
  const bar = Math.floor(s / 16) % chords.length;
  const pos = s % 16;
  const c = chords[bar]!;
  if (pos === 0) {
    v.pad(t, c.pad, spb * 16, 480 + bar * 260, 0.014);
    v.bass(t, c.bass, spb * 15, 0.07);
  }
  if (pos === 0 || pos === 8) v.kick(t, 0.15);
  if (pos === 2 || pos === 10) v.kick(t, 0.08);
  if (pos % 2 === 0) v.pluck(t, (pos % 4 === 0 ? 64 : 65) + octave, 0.016, 0.28);
  if (pos % 2 === 1) v.hat(t, 0.005);
}

// ───────────────────────── Sequenciador ─────────────────────────

class Sequencer {
  private timer: number | null = null;
  private stepIndex = 0;
  private nextTime = 0;
  readonly gain: GainNode;
  private voices: Voices;

  constructor(
    private ac: AudioContext,
    private def: TrackDef,
    bus: AudioNode,
    noise: AudioBuffer,
  ) {
    this.gain = ac.createGain();
    this.gain.gain.value = 0.0001;
    this.gain.connect(bus);
    this.voices = new Voices(ac, this.gain, noise);
  }

  start(level: number, fade = 1.6) {
    const now = this.ac.currentTime;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setValueAtTime(0.0001, now);
    this.gain.gain.exponentialRampToValueAtTime(level, now + fade);
    this.nextTime = now + 0.08;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  /** Recomeça a agenda a partir de agora (ex.: depois de a aba voltar ao foco). */
  resync() {
    this.nextTime = this.ac.currentTime + 0.08;
  }

  private schedule() {
    if (paused) return;
    const spb = 60 / this.def.bpm / 4;
    const horizon = this.ac.currentTime + 0.12;
    // Se o navegador atrasou muito (aba pesada), pula o trecho perdido em vez de amontoar notas.
    if (this.nextTime < this.ac.currentTime - 0.25) this.nextTime = this.ac.currentTime + 0.05;
    while (this.nextTime < horizon) {
      this.def.step(this.stepIndex, this.nextTime, this.voices, spb);
      this.nextTime += spb;
      this.stepIndex += 1;
    }
  }

  stop(fade = 1.2) {
    const now = this.ac.currentTime;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setValueAtTime(Math.max(0.0001, this.gain.gain.value), now);
    this.gain.gain.exponentialRampToValueAtTime(0.0001, now + fade);
    const timer = this.timer;
    window.setTimeout(() => {
      if (timer !== null) window.clearInterval(timer);
      this.gain.disconnect();
    }, fade * 1000 + 200);
    this.timer = null;
  }
}

let bus: GainNode | null = null;
let noise: AudioBuffer | null = null;
let current: { track: Track; seq: Sequencer; level: number } | null = null;
let wanted: { track: Track; level: number } | null = null;
let paused = false;

function ensureBus(ac: AudioContext) {
  if (bus && noise) return { bus, noise };
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 3;
  comp.connect(ac.destination);
  bus = ac.createGain();
  bus.gain.value = getPrefs().volume * 0.9;
  bus.connect(comp);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return { bus, noise };
}

function apply() {
  const p = getPrefs();
  if (!p.enabled || !wanted) {
    if (current) {
      current.seq.stop();
      current = null;
    }
    return;
  }
  if (current?.track === wanted.track) return;
  const ac = audioContext();
  if (!ac) return;
  const { bus: b, noise: n } = ensureBus(ac);
  current?.seq.stop();
  const seq = new Sequencer(ac, TRACKS[wanted.track], b, n);
  seq.start(wanted.level);
  current = { track: wanted.track, seq, level: wanted.level };
}

// Aba em segundo plano: a música some (os avisos de "sua vez" continuam).
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    if (!bus) return;
    const ac = audioContext();
    if (!ac) return;
    const now = ac.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
    bus.gain.exponentialRampToValueAtTime(paused ? 0.0001 : Math.max(0.0001, getPrefs().volume * 0.9), now + 0.4);
    if (!paused) current?.seq.resync();
  });
  // Navegadores só liberam áudio após um toque: retoma no primeiro gesto.
  const unlock = () => {
    if (wanted && getPrefs().enabled) {
      audioContext();
      apply();
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);
}

export const music = {
  /** Toca a faixa (ou nenhuma, com null). `level` é relativo ao volume escolhido. */
  play(track: Track | null, level = 1) {
    wanted = track ? { track, level } : null;
    apply();
  },
  stop() {
    wanted = null;
    apply();
  },
  setEnabled(enabled: boolean) {
    savePrefs({ ...getPrefs(), enabled });
    apply();
  },
  setVolume(volume: number) {
    savePrefs({ ...getPrefs(), volume });
    const ac = bus ? audioContext() : null;
    if (ac && bus) bus.gain.setTargetAtTime(Math.max(0.0001, volume * 0.9), ac.currentTime, 0.05);
  },
};

export function useMusicPrefs(): Prefs {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getPrefs,
  );
}

/** Para ajuste fino e testes: renderiza uma faixa offline (sem tocar nada). */
export async function renderTrackOffline(track: Track, seconds = 8, sampleRate = 22050, volume = 0.5): Promise<AudioBuffer> {
  const ac = new OfflineAudioContext(1, Math.ceil(seconds * sampleRate), sampleRate);
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 3;
  comp.connect(ac.destination);
  const gain = ac.createGain();
  gain.gain.value = volume * 0.9;
  gain.connect(comp);
  const nb = ac.createBuffer(1, sampleRate, sampleRate);
  const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const v = new Voices(ac as unknown as AudioContext, gain, nb);
  const def = TRACKS[track];
  const spb = 60 / def.bpm / 4;
  for (let i = 0, t = 0.05; t < seconds - 0.2; i++, t += spb) def.step(i, t, v, spb);
  return ac.startRendering();
}
