/**
 * Lógica pura da mesa 3D, sem three.js: o tempo da cena da pergunta,
 * o anúncio na tela e o controle de quadros e qualidade.
 */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

/** Quanto o braço de quem pergunta está apontando (0 a 1), pelo tempo desde a escolha. */
export function pointWeight(since: number): number {
  if (since <= 0) return 0;
  if (since < 0.35) return smooth(since / 0.35);
  if (since < 2.6) return 1;
  return smooth(clamp01(1 - (since - 2.6) / 0.5));
}

/** Quanto do arco "quem pergunta → quem responde" já foi desenhado (0 a 1). */
export function beamReveal(since: number): number {
  return clamp01(since / 0.6);
}

export interface AskBanner {
  from: string;
  to: string;
  /** Quem está vendo: quem pergunta, quem responde ou outro jogador. */
  who: 'asker' | 'target' | 'other';
}

/** Texto do anúncio grande: "Fabi pergunta para Ana" (ou "você"). Nulo antes da escolha. */
export function askBanner(askerId: string, targetId: string | null, myId: string, name: (id: string) => string): AskBanner | null {
  if (!targetId) return null;
  if (myId === askerId) return { from: 'Você', to: name(targetId), who: 'asker' };
  if (myId === targetId) return { from: name(askerId), to: 'você', who: 'target' };
  return { from: name(askerId), to: name(targetId), who: 'other' };
}

/** Desenha este quadro? Limita a `cap` por segundo (telas de 120 Hz desenham um sim, um não). */
export function frameDue(sinceLastMs: number, cap: number): boolean {
  return sinceLastMs >= 1000 / cap - 2;
}

export interface Perf {
  /** Resolução do desenho (pixelRatio). */
  ratio: number;
  shadows: boolean;
  /** Média móvel do tempo entre quadros, em segundos. */
  ema: number;
  /** Há quanto tempo está lento, em segundos. */
  slow: number;
  /** Depois de baixar a qualidade, tempo de espera antes de medir de novo. */
  settle: number;
}

const GOOD = 1 / 60;
const SLOW = 1 / 40;

export function perfStart(ratio: number, shadows: boolean): Perf {
  return { ratio, shadows, ema: GOOD, slow: 0, settle: 0 };
}

/**
 * Um passo do controle: se o aparelho ficar abaixo de ~40 quadros por segundo por 2 s,
 * baixa um degrau (resolução até 1, depois a sombra, por fim resolução até `floor`).
 * Nunca sobe sozinho, para não ficar oscilando.
 */
export function perfStep(p: Perf, dt: number, floor = 0.75): Perf {
  // Pulo de mais de 1 s: a aba estava escondida, não é o aparelho.
  if (dt > 1) return p;
  if (p.settle > 0) return { ...p, settle: Math.max(0, p.settle - dt) };
  const ema = p.ema * 0.9 + dt * 0.1;
  // Cada quadro conta no máximo 0,25 s (um engasgo sozinho não derruba); quadros bons esvaziam rápido.
  const slow = ema > SLOW ? p.slow + Math.min(dt, 0.25) : Math.max(0, p.slow - dt * 2);
  if (slow < 2) return { ...p, ema, slow };
  let { ratio, shadows } = p;
  if (ratio > 1) ratio = Math.max(1, ratio - 0.25);
  else if (shadows) shadows = false;
  else if (ratio > floor) ratio = Math.max(floor, ratio - 0.25);
  return { ratio, shadows, ema: GOOD, slow: 0, settle: 1 };
}
