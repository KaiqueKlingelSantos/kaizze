# KAIZZE

**Observe. Investigue. Descubra.**

KAIZZE é um jogo multiplayer de investigação e dedução social para 3 a 10 jogadores, jogado no navegador. Todos recebem um local secreto — menos o espião. Os jogadores se revezam fazendo perguntas, tentando desmascarar o infiltrado antes que ele descubra onde todos estão.

- Multiplayer em tempo real com Socket.IO e **servidor autoritativo**: papéis são sorteados e guardados no servidor, e cada cliente recebe só o próprio papel.
- 162 locais em 16 categorias (incluindo Brasil, Esportes, Natureza e uma categoria de fã de League of Legends), cada um com ícone, cores e funções próprios; o anfitrião também cria **locais da sala**.
- Modos: Clássico, Sem funções, **Modo texto** (perguntas digitadas) e **Campeão secreto** (o segredo é um campeão de LoL; cada partida sorteia 24 dos 171).
- **Sorteio equilibrado**: quem foi espião há pouco cai menos e locais recentes não repetem (repetir o espião cai de ~20% para ~7% com 5 jogadores).
- Mesa ilustrada com holofote na pergunta, histórico da rodada, última chance do espião, MVP, placar da sala e **card do resultado** para compartilhar (PNG gerado no navegador).
- **Salas sobrevivem a reinícios e deploys**: o estado vai para o banco e os jogadores reconectam sozinhos na mesma partida.
- Trilha sonora própria gerada em tempo real (Web Audio), por fase, com controle de música e efeitos.
- Jogue sem cadastro; perfil opcional com estatísticas, histórico, **personalização desbloqueável** (molduras, adesivos, títulos) e **código de recuperação** para levar o perfil a outro aparelho.
- 18 avatares ilustrados à mão em SVG — ETs, bonecos de neve e campeões originais — e um agente misterioso como mascote.
- Acessível (WCAG AA verificado com axe em todas as telas principais), modo leve para aparelhos modestos e política de segurança (CSP) estrita.

---

## Sumário

1. [Tecnologias](#tecnologias)
2. [Estrutura do projeto](#estrutura-do-projeto)
3. [Pré-requisitos](#pré-requisitos)
4. [Instalação](#instalação)
5. [Variáveis de ambiente](#variáveis-de-ambiente)
6. [Banco de dados](#banco-de-dados)
7. [Executar localmente](#executar-localmente)
8. [Testes](#testes)
9. [Build de produção](#build-de-produção)
10. [Hospedagem](#hospedagem)
11. [Atualizar após a publicação](#atualizar-após-a-publicação)
12. [Documentação adicional](#documentação-adicional)

---

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide, Zustand, React Router |
| Backend | Node.js 20+, TypeScript, Express, Socket.IO, Zod, Pino, Helmet |
| Dados | PostgreSQL 16, Prisma ORM |
| Testes | Vitest, Supertest, socket.io-client, Playwright (E2E) |
| Infraestrutura | Docker, Docker Compose, GitHub Actions |

## Estrutura do projeto

```
kaizze/
├── shared/      Contratos compartilhados: tipos, eventos Socket.IO, validação (Zod), catálogo de locais
├── backend/     Servidor HTTP + Socket.IO
│   └── src/
│       ├── domain/        Regras do jogo (GameEngine), modelo, configurações, catálogo
│       ├── services/      RoomManager: ciclo de vida das salas, timers, reconexão
│       ├── realtime/      Camada Socket.IO: validação, rate limit, permissões
│       ├── http/          Express: health check, API de perfis e locais
│       └── persistence/   Repositórios Prisma (e versões desativadas sem banco)
├── frontend/    Aplicação React
│   └── src/
│       ├── components/    ui/ (biblioteca), brand/ (logo, avatares), game/ (telas e peças do jogo)
│       ├── pages/         Landing, Lobby, Sala, Perfil
│       ├── store/         Estado em tempo real (Zustand)
│       └── lib/           Socket tipado, API HTTP, armazenamento local
├── prisma/      schema.prisma, migrações e seed
├── scripts/     e2e.mjs — partida completa com 5 jogadores pela interface
└── docs/        Arquitetura, regras, segurança e implantação
```

## Pré-requisitos

- **Node.js 20 ou superior** e npm 10+
- **PostgreSQL 14+** (opcional para jogar; necessário para perfis e histórico). Pode ser local, via Docker ou gerenciado (Supabase, Neon, Railway).
- Docker e Docker Compose (opcional)

## Instalação

```bash
git clone <url-do-repositorio> kaizze
```

```bash
cd kaizze
```

```bash
npm install
```

O `npm install` instala as três workspaces (`shared`, `backend`, `frontend`) de uma vez.

## Variáveis de ambiente

```bash
cp .env.example .env
```

| Variável | Onde | Descrição |
| --- | --- | --- |
| `NODE_ENV` | backend | `development`, `production` ou `test` |
| `PORT` / `HOST` | backend | Porta e interface (padrão `4000` / `0.0.0.0`) |
| `CORS_ORIGINS` | backend | Origens do frontend autorizadas, separadas por vírgula |
| `DATABASE_URL` | backend | Conexão PostgreSQL. **Opcional** — sem ela, perfis ficam desativados (a API responde 503 explicando) |
| `LOG_LEVEL` | backend | `info`, `debug`, `warn`… |
| `TRUST_PROXY` | backend | Nº de proxies à frente (Render/Railway: `1`) |
| `MAX_ROOMS` / `MAX_CONNECTIONS_PER_IP` | backend | Limites de proteção |
| `VITE_SERVER_URL` | frontend (build) | URL pública do backend. Em dev, vazio = `http://<host>:4000` |

O `.env` fica na raiz e é lido pelo backend e pelo Vite. Ele nunca deve ser commitado.

## Banco de dados

Com PostgreSQL disponível e `DATABASE_URL` configurada:

```bash
npm run db:migrate
```

```bash
npm run db:seed
```

- `db:migrate` aplica as migrações em desenvolvimento (`prisma migrate dev`).
- `db:seed` sincroniza categorias e locais do catálogo (idempotente).
- Em produção use `npm run db:deploy` (`prisma migrate deploy`) — o container do backend já faz isso ao iniciar.

Para subir só o banco via Docker:

```bash
docker compose up -d db
```

**Adicionar locais:** insira registros na tabela `Location` (com `categoryId` existente em `LocationCategory`) ou adicione entradas em `shared/src/locations/catalog.ts` e rode o seed. O servidor carrega os locais do banco ao iniciar; o motor do jogo só conhece a interface `LocationCatalog`.

## Executar localmente

Backend e frontend juntos:

```bash
npm run dev
```

Funciona em Windows, macOS e Linux. Ou separadamente:

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

- Frontend: http://localhost:5173
- Backend: http://localhost:4000/health

Para testar sozinho, abra **várias abas** do navegador: cada aba é um jogador diferente (são necessários 3). Recarregar uma aba reconecta o mesmo jogador.

Para testar com amigos na mesma rede, abra `http://<seu-ip-local>:5173` nos outros aparelhos e inclua essa origem em `CORS_ORIGINS`.

**GitHub Codespaces / Gitpod:** rode `npm run dev`, abra a porta **5173** (a 4000 é só o servidor e responde 404 na raiz) e, na aba *Ports*, mude a visibilidade da porta **4000** para **Public**. O frontend encontra o backend sozinho e o CORS aceita essas origens em desenvolvimento.

**Tudo via Docker** (banco + backend + frontend em modo produção):

```bash
docker compose up --build
```

Frontend em http://localhost:8080.

## Testes

Testes unitários e de integração (motor de regras, Socket.IO real, HTTP):

```bash
npm test
```

Incluindo os testes de persistência com PostgreSQL real:

```bash
TEST_DATABASE_URL=postgresql://kaizze:kaizze@localhost:5432/kaizze npm test
```

Tudo de uma vez (tipos, lint e testes de unidade), antes de enviar código:

```bash
npm run check
```

Testes ponta a ponta pela interface, em navegadores reais (requerem backend e frontend rodando, Playwright e `@axe-core/playwright`):

```bash
APP_URL=http://localhost:5173 node scripts/e2e.mjs        # partida completa com 5 jogadores
APP_URL=http://localhost:5173 node scripts/e2e-modes.mjs  # modo texto, locais da sala, Campeão secreto + acessibilidade
```

Cobertura atual:

| Suíte | O que verifica |
| --- | --- |
| `shared` (18) | Catálogo e resumo em sincronia, sanitização, validação de payloads, regras de personalização |
| `engine` (~56) | Turnos, votação, empate, palpite, desistências, sigilo, histórico, sorteio equilibrado (estatística), locais da sala, Campeão secreto, foto da sala |
| `socket.integration`, `cosmetics`, `restart` | Socket.IO real: permissões, isolamento, rate limit, vazamento de segredo, reconexão, personalização conferida no servidor, reinício do servidor no meio da partida |
| `http` / `persistence` | Health, CORS, cabeçalhos, 503 sem banco; perfis, estatísticas, histórico e troca do código de recuperação (PostgreSQL) |
| `frontend` (8) | MVP, arte dos locais (contraste ≥ 3:1), termos do modo campeão, compatibilidade com servidor antigo |
| `e2e.mjs` | Partida completa pela UI (inclui celular, sigilo no DOM, card do resultado, "jogar novamente" e reconexão) |
| `e2e-modes.mjs` | Modo texto, locais da sala, Campeão secreto e auditoria de acessibilidade (axe) |

## Build de produção

```bash
npm run build
```

- Backend: `backend/dist/index.js` (bundle ESM). Inicie com `npm start --workspace @kaizze/backend`.
- Frontend: `frontend/dist/` (estático). Defina `VITE_SERVER_URL` **antes** do build.

Imagens Docker (contexto na raiz):

```bash
docker build -f backend/Dockerfile -t kaizze-backend .
```

```bash
docker build -f frontend/Dockerfile --build-arg VITE_SERVER_URL=https://api.seudominio.com -t kaizze-frontend .
```

## Hospedagem

Arquitetura recomendada, toda com planos gratuitos:

| Parte | Serviço | Observação |
| --- | --- | --- |
| Frontend | **Vercel** ou **Cloudflare Pages** | Estático; `vercel.json` e `_redirects` já tratam as rotas da SPA |
| Backend | **Render** (Node) ou **Railway** | Precisa de WebSocket persistente — não use funções serverless |
| Banco | **Supabase** PostgreSQL | Use a connection string do *Session pooler* |

Passo a passo completo, limitações dos planos gratuitos e checklist em **[docs/DEPLOY.md](docs/DEPLOY.md)**.

Resumo:

1. Crie o banco no Supabase e copie a `DATABASE_URL`.
2. Publique o backend no Render com *New → Blueprint* (usa o `render.yaml`, runtime Node). Informe `DATABASE_URL` e `CORS_ORIGINS`. O serviço aplica migrações e carrega os locais ao iniciar.
3. Publique o frontend na Vercel com *Root Directory* `frontend`, build `npm run build` e `VITE_SERVER_URL=https://<seu-backend>.onrender.com`.
4. Volte ao backend e coloque a URL final do frontend em `CORS_ORIGINS`.

HTTPS é fornecido automaticamente pelas plataformas; o Socket.IO usa `wss://` sozinho quando a URL é `https://`.

## Atualizar após a publicação

1. Faça as alterações e rode `npm test` e `npm run build`.
2. Se mudou o `schema.prisma`, gere a migração localmente: `npm run db:migrate -- --name descricao`, e commite a pasta `prisma/migrations`.
3. Faça push para `main`. Vercel e Render reconstroem automaticamente quando o repositório está conectado; o backend aplica as novas migrações ao subir.
4. Confira `GET /health` no backend.

> As salas em andamento sobrevivem ao deploy: o servidor antigo grava o estado ao sair e o novo restaura cada sala quando o primeiro jogador reconecta. O campo `version` do `/health` mostra o commit no ar.

## Documentação adicional

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — camadas, fluxo de eventos, decisões
- [docs/GAME_RULES.md](docs/GAME_RULES.md) — regras completas, empates e desistências
- [docs/SECURITY.md](docs/SECURITY.md) — modelo de ameaças e proteções
- [docs/DEPLOY.md](docs/DEPLOY.md) — implantação passo a passo
- [docs/OPERATIONS.md](docs/OPERATIONS.md) — monitoramento, backup, deploy após o CI e solução de problemas
- [docs/TESTING.md](docs/TESTING.md) — como rodar e escrever os testes
- [docs/QA_REPORT.md](docs/QA_REPORT.md) — auditoria de qualidade (falhas em [BUGS.md](docs/BUGS.md), segurança em [SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md))
- [docs/CHANGELOG.md](docs/CHANGELOG.md) — mudanças por data
