import type { AvatarId } from '@kaizze/shared';

/** Corpos desenhados depois do protótipo (um por avatar que ainda não tinha o seu). */
export type ExtraBody =
  | 'olhudo'
  | 'tentaculo'
  | 'cosmonauta'
  | 'trino'
  | 'nevasca'
  | 'gravetinho'
  | 'sombra'
  | 'grom'
  | 'lyra'
  | 'vela'
  | 'morgana'
  | 'kenji';

/** Corpos 3D: os sete do protótipo aprovado e os do resto do elenco. */
export type BodyKind = 'agente' | 'zorg' | 'floco' | 'cavaleira' | 'arcano' | 'kitsune' | 'k7' | ExtraBody;

export const BODY_FOR: Record<AvatarId | 'agente', BodyKind> = {
  agente: 'agente',
  'et-verde': 'zorg',
  'et-ciclope': 'olhudo',
  'et-polvo': 'tentaculo',
  'et-astronauta': 'cosmonauta',
  'et-tres-olhos': 'trino',
  'neve-cartola': 'floco',
  'neve-gorro': 'nevasca',
  'neve-galhos': 'gravetinho',
  cavaleira: 'cavaleira',
  mago: 'arcano',
  raposa: 'kitsune',
  ninja: 'sombra',
  orc: 'grom',
  elfa: 'lyra',
  robo: 'k7',
  pirata: 'vela',
  bruxa: 'morgana',
  samurai: 'kenji',
};
