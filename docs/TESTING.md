# Testes

## Comandos

```bash
npm run check            # tipos + lint + testes automáticos (o mesmo que o CI roda primeiro)
npm test                 # testes automáticos dos 3 pacotes
npm run test:e2e         # ponta a ponta no navegador (precisa do servidor e do site rodando)
npm run test:itch        # lançador do itch.io (não precisa de servidor)
```

Os testes com banco real só rodam quando `TEST_DATABASE_URL` existe (o CI define):

```bash
TEST_DATABASE_URL=postgresql://kaizze:kaizze@localhost:5432/kaizze npm test -w backend
```

Para os testes ponta a ponta, suba servidor e site como o CI faz:

```bash
npm run build --workspace @kaizze/backend
VITE_SERVER_URL=http://localhost:4000 npm run build --workspace @kaizze/frontend
NODE_ENV=production PORT=4000 CORS_ORIGINS=http://localhost:4173 MAX_CONNECTIONS_PER_IP=200 node backend/dist/index.js &
npx --workspace @kaizze/frontend vite preview --port 4173 --strictPort &
APP_URL=http://localhost:4173 npm run test:e2e
```

`CORS_ORIGINS` precisa ser exatamente o endereço do site: desde o KZ-004 o
servidor recusa conexões em tempo real de outras origens.

## O que existe

| Camada | Ferramenta | Onde | Quantidade (29/12/2026) |
| --- | --- | --- | --- |
| Regras compartilhadas, validação, moderação | Vitest | `shared/src/*.test.ts` | 79 |
| Motor do jogo, servidor, HTTP, sockets, banco | Vitest + Socket.IO client + Supertest | `backend/test/` | 144 (132 sem banco) |
| Componentes e lógica do site | Vitest + `renderToStaticMarkup` | `frontend/src/__tests__/` | 165 |
| Ponta a ponta no navegador | Playwright + axe | `scripts/e2e*.mjs` | 4 roteiros |

### Testes do servidor por arquivo

- `engine.test.ts`: regras (início, turnos, votação, maioria na votação antecipada, empate, última chance, placar, modo texto, sorteio equilibrado, volta depois de reinício).
- `socket.integration.test.ts`: salas, permissões, partida completa com 5 jogadores e auditoria de sigilo, reconexão, sessão.
- `entry-safety.integration.test.ts`: queda durante a entrada e pedidos simultâneos (KZ-001, KZ-002).
- `transport.integration.test.ts`: polling sem WebSocket, origem da conexão, aviso de sala encerrada (KZ-004, KZ-005, KZ-009).
- `restart.integration.test.ts`: o servidor reinicia no meio da partida e no meio da votação (KZ-003).
- `join-race.integration.test.ts`: duas pessoas disputando a última vaga ou o mesmo apelido.
- `persistence.integration.test.ts`: perfis, histórico, LGPD e código de recuperação com PostgreSQL.
- `missions.integration.test.ts`: uma partida real soma nas missões ativas, missão completa vira experiência e apagar o perfil apaga as missões.
- `achievements.integration.test.ts`: duas partidas reais gravam voto certo, acerto na última chance e a sequência de vitórias (inclusive voltando a zero).
- `cosmetics`, `http`, `health`, `ip-limit`, `clientIp`, `rateLimiter`: partes menores.

### Ponta a ponta (`scripts/`)

- `e2e.mjs`: partida completa com 5 navegadores (um com tela de celular), resultado, card, nova partida e recarregar a página.
- `e2e-modes.mjs`: modo texto, locais da sala, Campeão secreto e acessibilidade (axe, 0 problemas graves).
- `e2e-lol.mjs`: League of Legends nos dois modos.
- `e2e-itch.mjs`: o pacote do itch.io (`npm run build:itch`). Simula o itch com
  uma página de outro endereço, moldura e sandbox: confere o zip, as abas novas
  de "Criar sala" e "Entrar", o código errado, a aba bloqueada pelo sandbox,
  celular em pé e janela deitada, axe e nenhum pedido a outro servidor (o site
  oficial é simulado; o teste nunca acessa a produção).

Os três primeiros rodam no CI desde o KZ-008; o do itch.io desde 09/12/2026.

O Chromium do CI desenha WebGL por software (SwiftShader). O site trata isso
como "sem placa de vídeo" e mostra o 2D na escolha e na sala, então os três
roteiros passam pelo 2D. O palco 3D é conferido por uma varredura local que
esconde o nome do SwiftShader (`WEBGL_debug_renderer_info`) para o site ligar
o 3D: escolha e sala em 360×740, iPhone 13, iPad, 1280×720 e 1920×1080, sala
com 1, 6 e 10 jogadores, alguém cai e volta, sai e entra com outro personagem,
o anfitrião remove alguém, e a perda do contexto WebGL volta para o 2D.

### Carga (`scripts/load-local.mjs`)

Simula jogadores de verdade em salas de 10 (criar, entrar, ficar pronto,
perguntar e responder em cadeia, chat leve) e mede o tempo de resposta do
servidor e quanto demora para os outros verem a mudança. **Só roda contra um
servidor local**: recusa qualquer endereço que não seja `localhost`.

```bash
MAX_CONNECTIONS_PER_IP=600 LOG_LEVEL=warn NODE_ENV=production PORT=4000 node backend/dist/index.js &
node scripts/load-local.mjs --players 100 --seconds 60 --pid $!
```

Resultados de 29/12/2026 em `docs/EVOLUCAO.md`, seção "Carga".

## Regras para testes novos

- Falha corrigida ganha primeiro um teste que reproduz o problema e falha; só depois vem a correção.
- Um teste que depende de tempo usa `FakeClock` (`backend/test/helpers.ts`), não espera de verdade.
- Corridas e quedas são simuladas com um repositório de perfis lento (veja `entry-safety.integration.test.ts`).
- Nada de testes contra produção: sempre servidor local.
