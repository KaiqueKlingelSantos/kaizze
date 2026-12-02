import { PersistenceDisabledError } from '../lib/errors';
import type { BalanceRepository, HealthProbe, MatchRecorder, ProfileRepository, RoomStore } from './repositories';

/**
 * Implementações usadas quando DATABASE_URL não está configurada.
 * O jogo funciona normalmente; perfis/histórico respondem com erro explícito
 * (HTTP 503) em vez de simular dados.
 */
export class DisabledProfileRepository implements ProfileRepository {
  readonly enabled = false;
  private fail(): never {
    throw new PersistenceDisabledError();
  }
  create = async () => this.fail();
  findByToken = async () => null;
  update = async () => this.fail();
  stats = async () => this.fail();
  rotate = async () => this.fail();
  history = async () => this.fail();
  remove = async () => this.fail();
}

export class DisabledMatchRecorder implements MatchRecorder {
  async record(): Promise<void> {
    /* sem banco configurado: nada a persistir */
  }
}

export const disabledBalance: BalanceRepository = { balance: async () => null };

export const disabledHealth: HealthProbe = { status: async () => 'disabled' };

/** Sem banco: as salas vivem só na memória (somem num reinício). */
export const disabledRoomStore: RoomStore = {
  enabled: false,
  save: async () => undefined,
  load: async () => null,
  remove: async () => undefined,
  purge: async () => undefined,
};
