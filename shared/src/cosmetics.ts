/**
 * Personalização desbloqueável: moldura do retrato, adesivo no canto e
 * título sob o nome. Valem para todos os personagens (não dependem do rosto).
 * O servidor confere as conquistas pelas estatísticas do perfil antes de
 * mostrar qualquer item aos outros jogadores.
 */

export const FRAMES = ['nenhuma', 'bronze', 'prata', 'ouro', 'neon', 'sombra'] as const;
export const STICKERS = ['nenhum', 'lupa', 'distintivo', 'mascara', 'estrela', 'raio', 'coroa'] as const;
export const TITLES = ['nenhum', 'recruta', 'detetive', 'interrogador', 'mestre-do-disfarce', 'agente-duplo', 'lenda'] as const;

export type FrameId = (typeof FRAMES)[number];
export type StickerId = (typeof STICKERS)[number];
export type TitleId = (typeof TITLES)[number];

export interface Cosmetics {
  frame: FrameId;
  sticker: StickerId;
  title: TitleId;
}

export const DEFAULT_COSMETICS: Cosmetics = { frame: 'nenhuma', sticker: 'nenhum', title: 'nenhum' };

/** Números do perfil usados nas conquistas. */
export interface Progress {
  gamesPlayed: number;
  gamesAsSpy: number;
  winsInvestigator: number;
  winsSpy: number;
}

export type Metric = 'gamesPlayed' | 'gamesAsSpy' | 'winsInvestigator' | 'winsSpy' | 'wins' | 'balanced';

export interface UnlockRule {
  label: string;
  /** Meta para desbloquear; ausente = sempre disponível. */
  metric?: Metric;
  goal?: number;
}

export function metricValue(p: Progress, metric: Metric): number {
  switch (metric) {
    case 'wins':
      return p.winsInvestigator + p.winsSpy;
    case 'balanced':
      return Math.min(p.winsInvestigator, p.winsSpy);
    default:
      return p[metric];
  }
}

/** Texto da meta, para a tela de personalização. */
export function requirementText(rule: UnlockRule): string {
  if (!rule.metric || !rule.goal) return 'Disponível';
  const n = rule.goal;
  const plural = (one: string, many: string) => (n === 1 ? one : many);
  switch (rule.metric) {
    case 'gamesPlayed':
      return `Jogue ${n} ${plural('partida', 'partidas')}`;
    case 'gamesAsSpy':
      return `Seja espião ${n} ${plural('vez', 'vezes')}`;
    case 'winsInvestigator':
      return `Vença ${n} ${plural('vez', 'vezes')} como investigador`;
    case 'winsSpy':
      return `Vença ${n} ${plural('vez', 'vezes')} como espião`;
    case 'wins':
      return `Some ${n} ${plural('vitória', 'vitórias')}`;
    case 'balanced':
      return `Vença ${n} ${plural('vez', 'vezes')} de cada lado`;
  }
}

export const FRAME_RULES: Record<FrameId, UnlockRule> = {
  nenhuma: { label: 'Sem moldura' },
  bronze: { label: 'Bronze', metric: 'gamesPlayed', goal: 1 },
  prata: { label: 'Prata', metric: 'gamesPlayed', goal: 10 },
  ouro: { label: 'Ouro', metric: 'gamesPlayed', goal: 30 },
  neon: { label: 'Neon', metric: 'winsInvestigator', goal: 5 },
  sombra: { label: 'Sombra', metric: 'winsSpy', goal: 3 },
};

export const STICKER_RULES: Record<StickerId, UnlockRule> = {
  nenhum: { label: 'Sem adesivo' },
  lupa: { label: 'Lupa', metric: 'gamesPlayed', goal: 3 },
  distintivo: { label: 'Distintivo', metric: 'winsInvestigator', goal: 1 },
  mascara: { label: 'Máscara', metric: 'winsSpy', goal: 1 },
  estrela: { label: 'Estrela', metric: 'gamesPlayed', goal: 20 },
  raio: { label: 'Raio', metric: 'winsInvestigator', goal: 15 },
  coroa: { label: 'Coroa', metric: 'wins', goal: 25 },
};

export const TITLE_RULES: Record<TitleId, UnlockRule> = {
  nenhum: { label: 'Sem título' },
  recruta: { label: 'Recruta', metric: 'gamesPlayed', goal: 1 },
  detetive: { label: 'Detetive', metric: 'winsInvestigator', goal: 3 },
  interrogador: { label: 'Interrogador', metric: 'gamesPlayed', goal: 15 },
  'mestre-do-disfarce': { label: 'Mestre do disfarce', metric: 'winsSpy', goal: 5 },
  'agente-duplo': { label: 'Agente duplo', metric: 'balanced', goal: 5 },
  lenda: { label: 'Lenda', metric: 'gamesPlayed', goal: 50 },
};

export function isUnlocked(rule: UnlockRule, progress: Progress | null): boolean {
  if (!rule.metric || !rule.goal) return true;
  return !!progress && metricValue(progress, rule.metric) >= rule.goal;
}

/** Mantém só o que o jogador já desbloqueou; o resto volta ao padrão. */
export function sanitizeCosmetics(requested: Partial<Cosmetics> | undefined, progress: Progress | null): Cosmetics {
  const frame = requested?.frame && isUnlocked(FRAME_RULES[requested.frame], progress) ? requested.frame : DEFAULT_COSMETICS.frame;
  const sticker =
    requested?.sticker && isUnlocked(STICKER_RULES[requested.sticker], progress) ? requested.sticker : DEFAULT_COSMETICS.sticker;
  const title = requested?.title && isUnlocked(TITLE_RULES[requested.title], progress) ? requested.title : DEFAULT_COSMETICS.title;
  return { frame, sticker, title };
}
