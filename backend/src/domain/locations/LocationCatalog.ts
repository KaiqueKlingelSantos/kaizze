import { CHAMPION_CATEGORY, CUSTOM_CATEGORY } from '@kaizze/shared';
import { CATEGORIES, LOCATIONS, type Location, type LocationCategory } from '@kaizze/shared';

/**
 * Catálogo de localizações. A lógica do jogo depende apenas desta classe,
 * então a origem dos dados (arquivo embutido ou banco) é intercambiável.
 */
export class LocationCatalog {
  private readonly byId: Map<string, Location>;
  private readonly categoryById: Map<string, LocationCategory>;

  constructor(
    locations: Location[],
    readonly categories: LocationCategory[],
  ) {
    this.byId = new Map(locations.map((l) => [l.id, l]));
    this.categoryById = new Map(categories.map((c) => [c.id, c]));
  }

  static bundled(): LocationCatalog {
    return new LocationCatalog(LOCATIONS, CATEGORIES);
  }

  get size(): number {
    return this.byId.size;
  }

  get(id: string): Location | undefined {
    return this.byId.get(id);
  }

  /** Rótulo da categoria de um local (campeões mostram a região). */
  categoryOf(location: Location): string {
    if (location.categoryId === CHAMPION_CATEGORY.id) return `Campeão · ${location.description ?? 'League of Legends'}`;
    return this.categoryName(location.categoryId);
  }

  categoryName(id: string): string {
    if (id === CUSTOM_CATEGORY.id) return CUSTOM_CATEGORY.name;
    return this.categoryById.get(id)?.name ?? id;
  }

  hasCategory(id: string): boolean {
    return this.categoryById.has(id);
  }

  inCategories(categoryIds: readonly string[]): Location[] {
    const set = new Set(categoryIds);
    return [...this.byId.values()].filter((l) => set.has(l.categoryId));
  }

  categoriesWithCounts(): (LocationCategory & { count: number })[] {
    return this.categories.map((c) => ({
      ...c,
      count: [...this.byId.values()].filter((l) => l.categoryId === c.id).length,
    }));
  }
}
