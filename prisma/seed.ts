/**
 * Popula categorias e locais a partir do catálogo embutido.
 * Idempotente: pode ser executado a cada deploy.
 *   npm run db:seed
 */
import { PrismaClient } from '@prisma/client';
import { CATEGORIES, LOCATIONS } from '../shared/src/locations/catalog';

const prisma = new PrismaClient();

async function main() {
  for (const [order, c] of CATEGORIES.entries()) {
    await prisma.locationCategory.upsert({
      where: { id: c.id },
      create: { id: c.id, name: c.name, order },
      update: { name: c.name, order },
    });
  }
  for (const l of LOCATIONS) {
    const data = { name: l.name, categoryId: l.categoryId, description: l.description ?? null, roles: l.roles };
    await prisma.location.upsert({ where: { id: l.id }, create: { id: l.id, ...data }, update: data });
  }
  console.log(`Seed concluído: ${CATEGORIES.length} categorias, ${LOCATIONS.length} locais.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
