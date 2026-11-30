#!/bin/sh
# Início em produção (Render): aplica migrações com novas tentativas espaçadas,
# carrega os locais e sobe o servidor. Evita o loop de reinícios que faz o
# Supabase bloquear temporariamente o IP após muitas falhas seguidas.
set -e

if [ -z "$DATABASE_URL" ]; then
  echo "[kaizze] DATABASE_URL ausente: iniciando sem persistência."
  exec node backend/dist/index.js
fi

tries=0
until npx prisma migrate deploy; do
  tries=$((tries + 1))
  if [ "$tries" -ge 6 ]; then
    echo "[kaizze] Banco inacessível após $tries tentativas."
    echo "[kaizze] Confira: DATABASE_URL usa o Session pooler (porta 5432), sem colchetes na senha,"
    echo "[kaizze] o projeto do Supabase está ativo e o IP não está em Database > Network Bans."
    exit 1
  fi
  wait=$((tries * 10))
  echo "[kaizze] Banco não respondeu (tentativa $tries). Nova tentativa em ${wait}s…"
  sleep "$wait"
done

npx tsx prisma/seed.ts
exec node backend/dist/index.js
