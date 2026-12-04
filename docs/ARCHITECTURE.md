# Arquitetura

## Visão geral

```
┌──────────────┐  HTTPS (REST)   ┌───────────────────────────────────────────┐   ┌────────────┐
│   Frontend   │ ───────────────▶│  Express  (health, perfis, locais)        │──▶│ PostgreSQL │
│ React + Vite │                 │                                           │   │  (Prisma)  │
│              │  WSS (Socket.IO)│  Socket.IO ─▶ RoomManager ─▶ GameEngine   │   └────────────┘
│   Zustand    │◀───────────────▶│   validação     salas/timers   regras     │
└──────────────┘                 └───────────────────────────────────────────┘
        ▲                                          │
        └──────────── @kaizze/shared ──────────────┘
          tipos · contratos de eventos · schemas Zod · catálogo
```

## Camadas do backend

| Camada | Arquivo(s) | Responsabilidade | Não conhece |
| --- | --- | --- | --- |
| Domínio | `domain/game/GameEngine.ts` | Todas as regras: início, turnos, votação, empate, palpite, desistência, prazos | Sockets, HTTP, banco |
| Serialização | `domain/game/serializer.ts` | Converte estado interno em público (lista de permissão) e papel privado | Transporte |
| Serviço | `services/RoomManager.ts` | Salas em memória, códigos, entrada/reconexão, timers, persistência de resultados | Socket.IO (usa a interface `Broadcaster`) |
| Tempo real | `realtime/socketServer.ts` | Registro de eventos com ack obrigatório, rate limit, validação Zod, tradução de erros | Regras |
| HTTP | `http/app.ts` | Health check, API de perfis, catálogo | Regras |
| Persistência | `persistence/*` | Repositórios Prisma e implementações "desativadas" | Regras |
| Composição | `server.ts` | Monta as dependências (injeção manual) | — |

Dependências apontam para dentro: o motor não importa nada de infraestrutura. `Clock` e `Random` são injetados, o que torna os testes determinísticos (relógio falso, PRNG com semente).

## Fluxo de uma ação

1. Cliente emite `game:vote` com `{ targetId }` e um callback de ack.
2. `socketServer` aplica rate limit, valida o payload com Zod (`.strict()` rejeita campos extras) e confirma que o socket pertence a uma sala.
3. `RoomManager.act` chama `GameEngine.vote`, que valida fase, participação, alvo e voto duplicado — lançando `GameError` se algo estiver errado.
4. O motor devolve eventos (`system`, `rolesAssigned`, `matchFinished`…). O manager os executa: mensagens de sistema, papéis privados, gravação no banco.
5. O manager reagenda o prazo da sala e transmite o novo estado público para o canal `room:<código>`.
6. O ack responde `{ ok: true }` ou `{ ok: false, error: { code, message } }`.

## Estado e sincronização

- O servidor é a única fonte de verdade. O cliente nunca calcula resultado, vez ou vencedor.
- Cada mudança gera um `room:state` completo (pequeno: < 10 KB). Mais simples e robusto que deltas, e elimina divergência.
- Cronômetros: o servidor envia `endsAt` (timestamp absoluto) e `serverNow`; o cliente calcula o deslocamento de relógio e exibe a contagem. O prazo real é aplicado por um `setTimeout` no servidor.
- Durante a votação o cronômetro da investigação é pausado (`endsAt = null`, `remainingMs` congelado).

## Reconexão

- Ao entrar, o servidor gera `playerId` + `token` aleatório (32 bytes). Só o hash SHA-256 fica em memória.
- O cliente guarda as credenciais no `localStorage`. A cada `connect` do Socket.IO, envia `room:resume`; o servidor compara o hash em tempo constante.
- Jogador desconectado continua na sala por 20 s (lobby) ou 90 s (partida). Votações e confirmações ignoram desconectados para não travar a mesa.
- Se a mesma sessão for retomada em outra aba, a aba antiga é desligada da sala.

## Persistência

- Salas e partidas vivem em memória (baixa latência). Cada mudança marca a sala como alterada e, em lote a cada 1,5 s, uma foto dela vai para `RoomSnapshot` (Map/Set serializados). Ao receber SIGTERM, o servidor grava todas as salas **antes** de desconectar os jogadores.
- A restauração é **sob demanda**: quando o primeiro jogador reconecta (`room:resume`) a um código que não está em memória, a foto é carregada. Isso combina com o deploy sem interrupção do Render: o servidor antigo já gravou o estado final quando os clientes chegam ao novo. Os prazos são deslocados pelo tempo fora do ar; fotos com mais de 30 min parados não voltam.
- Ao terminar uma partida, `MatchRecorder` grava `Match` + `MatchParticipant` e incrementa as estatísticas dos perfis numa transação.
- Perfis de convidado: token aleatório no navegador, hash no banco. O modelo `User` e a coluna `Profile.userId` já existem para vincular uma conta autenticada no futuro sem perder histórico.
- Sem `DATABASE_URL`, o servidor usa implementações desativadas: o jogo funciona e a API de perfis responde `503 persistence_disabled` — nunca dados simulados.

## Escalabilidade

Uma instância Node atende milhares de jogadores simultâneos (estado pequeno, eventos raros). Para escalar horizontalmente:

1. Adicione o `@socket.io/redis-adapter` para broadcast entre instâncias.
2. Use *sticky sessions* no balanceador (exigência do Socket.IO com polling).
3. Mova o estado das salas para Redis ou fixe cada sala a uma instância (hash do código).

A interface `Broadcaster` e o isolamento do `RoomManager` foram desenhados para essa troca sem tocar nas regras.

## Sorteio

- Com `fairDraw`, o peso de cada jogador no sorteio do espião vem da memória da sala (`Room.draw`): espião na última partida 0,3×, na penúltima 0,65×, nunca espião após 2+ partidas 1,4×. Locais recentes (até 10, no máximo metade da lista) ficam de fora enquanto houver outros.
- Modo "Campeão secreto": a lista da partida vem de `CHAMPIONS` (elenco completo em `CHAMPION_ROSTER`, por região) em vez do catálogo de locais. Cada partida sorteia `CHAMPION_POOL_SIZE` (24) campeões, ignorando o "Locais na lista"; o resto do motor é o mesmo.

## Frontend

- `store/game.ts` — único ponto que ouve o socket; telas leem o estado via seletores.
- `lib/socket.ts` — `request(event, payload)` tipado a partir de `ClientToServerEvents`, com timeout.
- `components/ui` — biblioteca própria (Button, Panel, Field, Switch, Stepper, Segmented, Dialog, Toast) com tokens definidos em `styles/index.css`.
- `components/game/screens` — uma tela por fase; `pages/Room.tsx` escolhe a tela pelo `phase` do estado público.
- Nenhuma regra de negócio na interface: botões refletem permissões, mas o servidor revalida tudo.
- `lib/music.ts` — trilha procedural (Web Audio) com agendamento antecipado e crossfade; `lib/sfx.ts` — efeitos; os dois compartilham um AudioContext.
- `lib/locationArt.tsx` — ícone, paleta e padrão de cada local; `lib/shareCard.ts` — card do resultado em canvas (carregado sob demanda junto com `react-dom/server`).
- Desempenho: o pacote `shared` é marcado sem efeitos colaterais e a página inicial usa só `CATALOG_STATS`/`LOCATION_NAMES`, para o catálogo completo e os validadores não entrarem no carregamento inicial (≈43 KB compactados).

## Identidade visual

- Paleta: noite azul-marinho (`ink-*`) com céu estrelado discreto, azul elétrico (`signal`) para ações e violeta para o espião. Superfícies sólidas, sem efeito de vidro.
- Tipografia: Rubik (títulos e botões), Geist (texto), Geist Mono apenas para números e o código da sala.
- Botões de jogo com "degrau" inferior que afunda ao clicar.
- Personagens ilustrados em SVG próprio (`components/brand/characters.tsx`): 5 ETs, 3 bonecos de neve, 10 campeões originais e o agente misterioso (mascote e representação do espião). Todos são desenhos originais do KAIZZE.
- Cenas ilustradas (`components/brand/Illustrations.tsx`): fila de suspeitos no topo do site e cartas de papel ilustradas.
- Para criar um personagem: adicione o id em `AVATAR_IDS` (`shared/src/constants.ts`), desenhe em `characters.tsx` (viewBox 64×64, busto apoiado na borda inferior) e confira em `/dev/avatares` (somente em desenvolvimento).
