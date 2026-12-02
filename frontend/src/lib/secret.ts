import type { GameMode } from '@kaizze/shared';

/** Palavras do segredo da partida: um local (padrão) ou um campeão de LoL. */
export interface SecretTerms {
  champion: boolean;
  /** "Locais" / "Campeões" */
  plural: string;
  listTitle: string;
  secretLabel: string;
  wasLabel: string;
  filter: string;
  guessTitle: string;
  lastChance: string;
  lastChanceHint: string;
  spyHint: string;
}

const LOCATION: SecretTerms = {
  champion: false,
  plural: 'Locais',
  listTitle: 'Locais possíveis',
  secretLabel: 'Local secreto',
  wasLabel: 'O local secreto era',
  filter: 'Filtrar locais',
  guessTitle: 'Arriscar o local?',
  lastChance: 'Última chance: onde vocês estão?',
  lastChanceHint: 'Acerte o local e você vira o jogo. Errou ou o tempo acabou, os investigadores vencem.',
  spyHint: 'Descobriu o local? Use a mira ao lado dele para arriscar.',
};

const CHAMPION: SecretTerms = {
  champion: true,
  plural: 'Campeões',
  listTitle: 'Campeões possíveis',
  secretLabel: 'Campeão secreto',
  wasLabel: 'O campeão secreto era',
  filter: 'Filtrar campeões',
  guessTitle: 'Arriscar o campeão?',
  lastChance: 'Última chance: quem vocês são?',
  lastChanceHint: 'Acerte o campeão e você vira o jogo. Errou ou o tempo acabou, os investigadores vencem.',
  spyHint: 'Descobriu o campeão? Use a mira ao lado dele para arriscar.',
};

export const secretTerms = (mode: GameMode | undefined): SecretTerms => (mode === 'champions' ? CHAMPION : LOCATION);

/** Pelo id: campeões do modo "Campeão secreto" começam com "champ-". */
export const isChampionId = (id: string) => id.startsWith('champ-');
