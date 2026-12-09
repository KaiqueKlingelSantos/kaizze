# Implantação

Arquitetura alvo, sem custo obrigatório:

```
Vercel / Cloudflare Pages  ──HTTPS/WSS──▶  Render / Railway (Docker)  ──▶  Supabase PostgreSQL
      frontend estático                     backend Node + Socket.IO          perfis e histórico
```

## 1. Banco — Supabase

1. Crie um projeto em supabase.com (plano Free).
2. *Project Settings → Database → Connection string*. Use o **Session pooler** (porta `5432`) — conexões persistentes funcionam bem com Prisma. Evite o *Transaction pooler* (6543) sem configurar `pgbouncer=true`.
3. A URL tem o formato `postgresql://postgres.<ref>:<senha>@aws-0-<região>.pooler.supabase.com:5432/postgres`.
4. Não é preciso rodar nada manualmente: o container do backend aplica migrações e o seed ao iniciar. Para rodar a partir da sua máquina:

```bash
DATABASE_URL="<url>" npm run db:deploy
```

```bash
DATABASE_URL="<url>" npm run db:seed
```

**Limites do Free:** 500 MB de banco (sobra para centenas de milhares de partidas); projetos inativos por 7 dias são pausados e precisam ser reativados no painel.

Alternativas: Neon (serverless, Free generoso), Railway PostgreSQL (crédito mensal), PostgreSQL do Render (o Free **expira após 30 dias**).

## 2. Backend — Render

Opção A — Blueprint (recomendado): *New → Blueprint*, aponte para o repositório. O `render.yaml` cria o serviço com tudo configurado; o Render só pede `CORS_ORIGINS` e `DATABASE_URL`.

Opção B — manual: *New → Web Service → repositório*:

| Campo | Valor |
| --- | --- |
| Runtime | Node |
| Build Command | `npm ci --include=dev && npx prisma generate && npm run build --workspace @kaizze/backend` |
| Start Command | `sh scripts/render-start.sh` |
| Health Check Path | `/health` |

Variáveis de ambiente:

| Variável | Valor |
| --- | --- |
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22` |
| `DATABASE_URL` | URL do Supabase |
| `CORS_ORIGINS` | `https://seu-app.vercel.app` (adicione domínios próprios separados por vírgula). Vale também para a conexão em tempo real: um site fora da lista não conecta. |
| `TRUST_PROXY` | `3` (quantidade de proxies do Render; confira em `forwardedHops` no `/health`, veja `docs/OPERATIONS.md`) |
| `METRICS_TOKEN` | Opcional. Chave para ler as métricas de uso (mínimo de 24 caracteres; veja `docs/OPERATIONS.md`, seção 8). Sem ela, a leitura fica desligada, mas a contagem continua. |

O `--include=dev` é necessário: com `NODE_ENV=production` o npm pularia as ferramentas de build (Prisma CLI, tsup, tsx). O comando de início aplica migrações e carrega os locais antes de subir o servidor. O Render injeta `PORT` automaticamente. Teste em `https://<serviço>.onrender.com/health` — deve responder `"database":"up"`.

**Limites do Free do Render:** o serviço hiberna após ~15 min sem tráfego e leva ~30–60 s para acordar (o primeiro acesso fica lento); 750 h/mês. Um redeploy ou hibernação reinicia o servidor; as salas são gravadas no banco e voltam de onde pararam (até 30 min fora do ar). Para reduzir a hibernação, use um monitor de uptime (ver abaixo) ou um plano pago.

> O `backend/Dockerfile` continua disponível para Railway, Fly.io ou VPS.

### Alternativa — Railway

*New Project → Deploy from GitHub*. Em *Settings*: Builder **Dockerfile**, caminho `backend/Dockerfile`. Adicione as mesmas variáveis. Railway não hiberna, mas o plano gratuito é um crédito mensal limitado.

### Alternativa — Fly.io / VPS

Qualquer serviço que rode um container Docker com WebSocket persistente funciona. Atrás de Nginx, inclua os cabeçalhos de upgrade:

```nginx
location / {
  proxy_pass http://127.0.0.1:4000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

> Não use funções serverless (Vercel Functions, Netlify Functions) para o backend: elas não mantêm conexões WebSocket.

## 3. Frontend — Vercel

*Add New → Project → repositório*:

| Campo | Valor |
| --- | --- |
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Env `VITE_SERVER_URL` | `https://<serviço>.onrender.com` |

A Vercel detecta o monorepo e instala as workspaces. O `frontend/vercel.json` reescreve as rotas da SPA para `index.html` (links como `/sala/K7Q2MX` funcionam ao recarregar).

### Alternativa — Cloudflare Pages

| Campo | Valor |
| --- | --- |
| Build command | `npm run build --workspace @kaizze/frontend` |
| Build output | `frontend/dist` |
| Root directory | `/` |
| Env | `VITE_SERVER_URL`, `NODE_VERSION=22` |

O arquivo `frontend/public/_redirects` trata as rotas da SPA.

## 4. Fechar o ciclo

1. Copie a URL final do frontend e adicione em `CORS_ORIGINS` no backend.
2. Abra o site, crie uma sala e entre de outro aparelho pelo link de convite.
3. Abra `/perfil` e crie um perfil — confirma a conexão com o banco.

## Domínio próprio

- Frontend: adicione o domínio na Vercel (ex.: `kaizze.com.br`).
- Backend: adicione um subdomínio no Render (ex.: `api.kaizze.com.br`).
- Atualize `VITE_SERVER_URL` (e faça redeploy do frontend) e `CORS_ORIGINS`.
- Certificados HTTPS são emitidos automaticamente pelas duas plataformas.

## Checklist de produção

- [ ] `GET /health` responde `status: ok` e `database: up`
- [ ] `CORS_ORIGINS` contém só seus domínios
- [ ] `VITE_SERVER_URL` aponta para `https://` (o Socket.IO usa `wss://` automaticamente)
- [ ] `TRUST_PROXY` igual ao `forwardedHops` do `/health` (hoje `3` no Render)
- [ ] Partida de teste com 3+ aparelhos concluída
- [ ] Logs do backend (JSON) visíveis no painel da plataforma

## Logs e monitoramento

- O backend emite logs estruturados em JSON (Pino) no stdout — o Render/Railway exibe e permite busca.
- `GET /health` retorna `uptime`, estado do banco, jogadores online e salas ativas; use num monitor gratuito (UptimeRobot, Better Stack) — isso também mantém o Render Free acordado durante o dia.

## Atualizações

1. `npm test && npm run build` localmente.
2. Mudou o schema? `npm run db:migrate -- --name minha_mudanca` e commite `prisma/migrations/`.
3. `git push` na branch conectada. Vercel e Render reconstroem sozinhos; o backend aplica migrações ao iniciar.
4. Confira `/health`. Em caso de problema, ambos os painéis permitem voltar ao deploy anterior com um clique.
