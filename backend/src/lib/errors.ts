import type { ErrorCode } from '@kaizze/shared';

const DEFAULT_MESSAGES: Record<ErrorCode, string> = {
  invalid_payload: 'Dados inválidos.',
  rate_limited: 'Muitas ações em pouco tempo. Aguarde um instante.',
  room_not_found: 'Sala não encontrada. Confira o código.',
  room_full: 'A sala está cheia.',
  match_in_progress: 'Uma partida já está em andamento nesta sala.',
  nickname_taken: 'Esse apelido já está em uso nesta sala.',
  not_in_room: 'Você não está em uma sala.',
  not_host: 'Apenas o anfitrião pode fazer isso.',
  invalid_phase: 'Essa ação não está disponível agora.',
  not_your_turn: 'Não é a sua vez.',
  invalid_target: 'Jogador inválido para essa ação.',
  not_enough_players: 'Jogadores insuficientes.',
  already_voted: 'Você já votou.',
  early_vote_disabled: 'A votação antecipada está desativada nesta sala.',
  early_vote_used: 'Você já convocou uma votação nesta partida.',
  not_spy: 'Apenas o espião pode tentar adivinhar o local.',
  invalid_session: 'Sessão expirada ou inválida.',
  internal: 'Erro interno. Tente novamente.',
};

export class GameError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message?: string,
  ) {
    super(message ?? DEFAULT_MESSAGES[code]);
    this.name = 'GameError';
  }
}

export class PersistenceDisabledError extends Error {
  constructor() {
    super('Persistência desativada: configure DATABASE_URL para habilitar perfis e histórico.');
    this.name = 'PersistenceDisabledError';
  }
}
