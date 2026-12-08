/**
 * Palco 3D da escolha de personagem e da sala de espera: quando aparece,
 * onde cada boneco fica na fila e o que muda quando a sala muda.
 * Funções puras (sem three.js), para o 2D decidir sem baixar o 3D.
 */
import { hasFastWebGL, hasWebGL } from '@/lib/webgl';
import type { BodyKind } from './avatars3d';

export interface Figure {
  id: string;
  body: BodyKind;
  /** Caiu da conexão: o boneco cochila. */
  away: boolean;
}

export interface StageEnv {
  /** Há WebGL2 (mesmo que desenhado na CPU): dá para ligar o 3D. */
  webgl: boolean;
  /** WebGL com placa de vídeo de verdade: o 3D pode vir ligado sozinho. */
  fastGL: boolean;
  reducedMotion: boolean;
  saveData: boolean;
  /** Toque como entrada principal (celular, tablet): o 3D começa desligado para poupar bateria. */
  touch: boolean;
}

/** O botão "3D" aparece sempre que o navegador desenha 3D. */
export function stage3dAvailable(env: StageEnv): boolean {
  return env.webgl;
}

/** Sem escolha da pessoa (`pref` null), liga só onde não vai pesar nem incomodar. */
export function stage3dEnabled(o: StageEnv & { pref: boolean | null }): boolean {
  if (!o.webgl) return false;
  return o.pref ?? (o.fastGL && !o.reducedMotion && !o.saveData && !o.touch);
}

/** Por que o 3D não veio ligado sozinho (texto para o botão), ou null. */
export function stage3dWhyOff(env: StageEnv): string | null {
  if (!env.webgl) return 'Seu navegador está sem 3D. No Chrome, ligue em Configurações › Sistema › "Usar aceleração de hardware quando disponível" e reabra o navegador.';
  if (!env.fastGL) return 'Seu navegador está desenhando sem a placa de vídeo, então o 3D começa desligado (pode ficar lento). Toque para ligar mesmo assim.';
  if (env.reducedMotion) return 'Seu aparelho pede menos movimento (no Windows: Efeitos de animação), então o 3D começa desligado. Toque para ligar.';
  if (env.saveData) return 'A economia de dados está ligada, então o 3D começa desligado. Toque para ligar.';
  if (env.touch) return 'No celular o 3D começa desligado para poupar bateria. Toque para ligar.';
  return null;
}

export function stage3dEnv(): StageEnv {
  if (typeof window === 'undefined') return { webgl: false, fastGL: false, reducedMotion: false, saveData: false, touch: false };
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return {
    webgl: hasWebGL(),
    fastGL: hasFastWebGL(),
    reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    saveData: conn?.saveData === true,
    touch: window.matchMedia?.('(pointer: coarse)').matches ?? false,
  };
}

/** Espaço mínimo de cada boneco na fila, para o nome caber embaixo dele. */
const MIN_PX = 72;
const GAP = 1.0;
const BACK_Z = -0.9;

/** Uma fileira quando todos cabem com folga para o nome; senão duas. */
export function lineupCols(widthPx: number, n: number): number {
  return widthPx / Math.max(1, n) >= MIN_PX ? n : Math.ceil(n / 2);
}

/**
 * Quantas colunas e quantas vagas cabem. Com uma fileira, as vagas entram nela;
 * se os jogadores já precisam de duas, as vagas só ocupam o que sobrar nessas duas.
 */
export function lineupFit(widthPx: number, players: number, open: number): { cols: number; open: number; rows: 1 | 2 } {
  const all = lineupCols(widthPx, players + open);
  if (all >= players + open) return { cols: all, open, rows: 1 };
  const cols = lineupCols(widthPx, players);
  const rows = cols < players ? 2 : 1;
  return { cols, open: Math.max(0, Math.min(open, rows * cols - players)), rows };
}

/** Posições na fila: a da frente com `cols` bonecos, o resto atrás. Cada fileira centrada. */
export function lineupPositions(n: number, cols: number): { x: number; z: number; row: number }[] {
  const c = Math.max(1, Math.min(cols, n));
  const front = n > c ? c : n;
  const row = (count: number, z: number, r: number) =>
    Array.from({ length: count }, (_, i) => ({ x: (i - (count - 1) / 2) * GAP, z, row: r }));
  return [...row(front, 0, 0), ...row(n - front, BACK_Z, 1)];
}

export function diffFigures(prev: Figure[], next: Figure[]): { add: Figure[]; remove: string[]; rebuild: Figure[] } {
  const before = new Map(prev.map((f) => [f.id, f]));
  const ids = new Set(next.map((f) => f.id));
  return {
    add: next.filter((f) => !before.has(f.id)),
    remove: prev.filter((f) => !ids.has(f.id)).map((f) => f.id),
    rebuild: next.filter((f) => {
      const b = before.get(f.id);
      return !!b && b.body !== f.body;
    }),
  };
}
