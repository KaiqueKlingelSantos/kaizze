import type { AvatarId } from '@kaizze/shared';

/** Corpos 3D desenhados. "provisorio" é o boneco na cor do jogador até o avatar ganhar o seu. */
export type BodyKind = 'agente' | 'zorg' | 'floco' | 'cavaleira' | 'arcano' | 'kitsune' | 'k7' | 'provisorio';

export const BODY_FOR: Record<AvatarId | 'agente', BodyKind> = {
  agente: 'agente',
  'et-verde': 'zorg',
  'et-ciclope': 'provisorio',
  'et-polvo': 'provisorio',
  'et-astronauta': 'provisorio',
  'et-tres-olhos': 'provisorio',
  'neve-cartola': 'floco',
  'neve-gorro': 'provisorio',
  'neve-galhos': 'provisorio',
  cavaleira: 'cavaleira',
  mago: 'arcano',
  raposa: 'kitsune',
  ninja: 'provisorio',
  orc: 'provisorio',
  elfa: 'provisorio',
  robo: 'k7',
  pirata: 'provisorio',
  bruxa: 'provisorio',
  samurai: 'provisorio',
};

export const READY_BODIES: ReadonlySet<BodyKind> = new Set(Object.values(BODY_FOR).filter((b) => b !== 'provisorio'));
