import { CUSTOM_CATEGORY, OPT_IN_CATEGORIES, maxSpiesFor, settingsSchema, type GameSettings, type SettingsPatch } from '@kaizze/shared';
import { GameError } from '../../lib/errors';
import type { LocationCatalog } from '../locations/LocationCatalog';

export function defaultSettings(catalog: LocationCatalog): GameSettings {
  return {
    maxPlayers: 8,
    spyCount: 1,
    roundMinutes: 8,
    categories: catalog.categories.map((c) => c.id).filter((id) => !OPT_IN_CATEGORIES.includes(id)),
    mode: 'classic',
    allowEarlyVote: true,
    voteSeconds: 45,
    tieRule: 'revote',
    poolSize: 24,
    spyLastChance: true,
    textMode: false,
    turnSeconds: 0,
    isPublic: false,
    fairDraw: true,
    customLocations: [],
  };
}

/**
 * Aplica um patch às configurações, validando tipos, limites e regras
 * que dependem de mais de um campo ou do estado da sala.
 */
export function applySettingsPatch(
  current: GameSettings,
  patch: SettingsPatch,
  ctx: { catalog: LocationCatalog; currentPlayers: number },
): GameSettings {
  const merged = settingsSchema.safeParse({ ...current, ...patch });
  if (!merged.success) {
    throw new GameError('invalid_payload', merged.error.issues[0]?.message ?? 'Configuração inválida.');
  }
  const next = merged.data;

  const categories = [...new Set(next.categories)];
  const unknown = categories.find((c) => !ctx.catalog.hasCategory(c));
  if (unknown) throw new GameError('invalid_payload', `Categoria desconhecida: ${unknown}`);
  if (ctx.catalog.inCategories(categories).length + next.customLocations.length < 5) {
    throw new GameError('invalid_payload', 'Selecione categorias (ou crie locais da sala) com pelo menos 5 locais no total.');
  }

  if (next.maxPlayers < ctx.currentPlayers) {
    throw new GameError('invalid_payload', `Já há ${ctx.currentPlayers} jogadores na sala.`);
  }
  if (next.spyCount > maxSpiesFor(next.maxPlayers)) {
    throw new GameError(
      'invalid_payload',
      `Com até ${next.maxPlayers} jogadores, o máximo é ${maxSpiesFor(next.maxPlayers)} espião(ões).`,
    );
  }
  return { ...next, categories };
}

/** Locais da sala viram locais normais da partida (sem funções: cada um inventa a sua). */
export function customLocationsOf(settings: GameSettings) {
  return settings.customLocations.map((name, i) => ({ id: `${CUSTOM_CATEGORY.id}-${i + 1}`, name, categoryId: CUSTOM_CATEGORY.id, roles: [] as string[] }));
}
