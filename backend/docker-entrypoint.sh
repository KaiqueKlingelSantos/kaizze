#!/bin/sh
# Aplica migrações e popula os locais antes de iniciar (idempotente).
set -e
if [ -n "$DATABASE_URL" ]; then
  echo "[kaizze] aplicando migrações…"
  npx prisma migrate deploy
  echo "[kaizze] sincronizando catálogo de locais…"
  npx tsx prisma/seed.ts
else
  echo "[kaizze] DATABASE_URL ausente: iniciando sem persistência."
fi
exec "$@"
