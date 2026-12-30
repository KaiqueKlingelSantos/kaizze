/**
 * Limites e valores padrão do jogo. São a fonte única de verdade:
 * o servidor valida contra eles e a interface os usa para montar os controles.
 */
export const LIMITS = {
  players: { min: 3, max: 10 },
  roundMinutes: { min: 3, max: 15 },
  voteSeconds: { min: 20, max: 120 },
  poolSize: { min: 10, max: 40 },
  nickname: { min: 2, max: 20 },
  chatMessage: { max: 240 },
  /** Tamanho máximo de pergunta/resposta no modo texto (mantém o ritmo). */
  questionText: { min: 2, max: 140 },
  chatHistory: 60,
  /** Locais criados pelo anfitrião para a própria sala. */
  customLocations: { max: 30, nameMin: 2, nameMax: 40 },
} as const;

/** Categorias que começam desligadas nas salas novas (o anfitrião liga se o grupo quiser). */
export const OPT_IN_CATEGORIES: readonly string[] = ['lol'];

/** Categoria especial com os locais criados na sala. */
export const CUSTOM_CATEGORY = { id: 'sala', name: 'Locais da sala' } as const;

/** Alfabeto sem caracteres ambíguos (0/O, 1/I/L) para códigos de sala. */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;

/** Tempo máximo por vez (0 = sem limite). */
export const TURN_SECONDS = [0, 30, 45, 60, 90] as const;

export const GAME_MODES = ['classic', 'no_roles', 'champions'] as const;

/** No modo "Campeão secreto", quantos campeões cada partida sorteia para a lista. */
export const CHAMPION_POOL_SIZE = 24;
export type GameMode = (typeof GAME_MODES)[number];

export const GAME_MODE_LABELS: Record<GameMode, { name: string; description: string }> = {
  classic: {
    name: 'Clássico',
    description: 'Investigadores recebem o local e uma função dentro dele.',
  },
  no_roles: {
    name: 'Sem funções',
    description: 'Investigadores recebem apenas o local. Mais difícil de blefar.',
  },
  champions: {
    name: 'Campeão secreto',
    description: 'O segredo é um campeão de LoL; o espião tenta adivinhar qual.',
  },
};

export const TIE_RULES = ['revote', 'spy_wins'] as const;
export type TieRule = (typeof TIE_RULES)[number];

export const TIE_RULE_LABELS: Record<TieRule, string> = {
  revote: 'Nova votação entre os empatados',
  spy_wins: 'Empate favorece o espião',
};

/** Avatares: identificadores estáveis, a arte é desenhada no cliente. */
export const AVATAR_IDS = [
  // ETs
  'et-verde',
  'et-ciclope',
  'et-polvo',
  'et-astronauta',
  'et-tres-olhos',
  // Bonecos de neve
  'neve-cartola',
  'neve-gorro',
  'neve-galhos',
  // Campeões (personagens originais do KAIZZE)
  'cavaleira',
  'mago',
  'raposa',
  'ninja',
  'orc',
  'elfa',
  'robo',
  'pirata',
  'bruxa',
  'samurai',
] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

/**
 * Máximo de espiões permitido para uma quantidade de jogadores.
 * Mantém os espiões sempre em minoria clara.
 */
export function maxSpiesFor(playerCount: number): number {
  if (playerCount >= 8) return 3;
  if (playerCount >= 5) return 2;
  return 1;
}

/** Tempo de tolerância para reconexão (ms). */
export const RECONNECT_GRACE_MS = {
  lobby: 20_000,
  match: 90_000,
} as const;

/** Tempo máximo na tela de revelação antes de iniciar automaticamente (ms). */
export const REVEAL_TIMEOUT_MS = 90_000;

/** Tempo da última chance do espião (ms). */
export const LAST_CHANCE_MS = 30_000;

/** Pontuação do placar da sala. */
export const SCORING = {
  /** Cada investigador quando o time vence. */
  investigatorWin: 1,
  /** Bônus para quem votou no espião na votação que o pegou. */
  correctVote: 1,
  /** Cada espião que sobrevive (acusação errada, sem consenso). */
  spySurvives: 2,
  /** Espião que acerta o local. */
  spyGuess: 3,
} as const;

/**
 * Mínimo para uma partida contar no perfil (estatísticas, enfeites e nível):
 * 1 minuto de investigação ou 3 perguntas. Partidas mais curtas valem na sala,
 * mas não somam: assim ninguém "fabrica" vitórias com várias abas.
 */
export const PROFILE_MATCH_MIN = { seconds: 60, questions: 3 } as const;

export const countsForProfile = (durationSec: number, questions: number): boolean =>
  durationSec >= PROFILE_MATCH_MIN.seconds || questions >= PROFILE_MATCH_MIN.questions;
