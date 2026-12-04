# Falhas encontradas — auditoria de 04/12/2026

Registro de cada falha da auditoria de qualidade (detalhes do processo em
`QA_REPORT.md`). **Comprovada** quer dizer reproduzida com um teste ou script
antes da correção; **vista no código** quer dizer identificada lendo o código,
sem reprodução prévia.

| ID | Nome | Gravidade | Situação |
| --- | --- | --- | --- |
| KZ-001 | Pedidos simultâneos de "criar sala" deixam salas órfãs | ALTO | Corrigida |
| KZ-002 | Queda durante a entrada cria jogador fantasma "online" | ALTO | Corrigida |
| KZ-003 | Reinício no meio da votação decide a partida com quem já votou | ALTO | Corrigida |
| KZ-009 | Conexão de reserva (polling) respondia 404: sem WebSocket, ninguém jogava | ALTO | Corrigida |
| KZ-004 | Tempo real aceitava conexões de qualquer site | MÉDIO | Corrigida |
| KZ-005 | Sala encerrada após 12 h sumia sem aviso | BAIXO | Corrigida |
| KZ-006 | Teste de saúde escondia o motivo da queda do banco | BAIXO | Corrigida |
| KZ-007 | Documentação contraditória sobre `TRUST_PROXY` | BAIXO | Corrigida |
| KZ-008 | CI sem `npm audit` e sem o e2e de League of Legends | BAIXO | Corrigida |

---

## KZ-001 · Pedidos simultâneos de "criar sala" deixam salas órfãs

- **Gravidade:** ALTO · **Tipo:** comprovada
- **Arquivo:** `backend/src/realtime/socketServer.ts` (eventos `room:create`, `room:join`, `room:resume`)
- **Como reproduzir:** pela mesma conexão, enviar 2 ou 3 `room:create` ao mesmo tempo. Cada um criava uma sala; ao fechar a conexão, uma delas ficava com um anfitrião "online".
- **Causa raiz:** o handler saía da sala atual e então esperava o banco (consulta do perfil). Um segundo pedido começava antes de o primeiro terminar, e cada um entrava numa sala diferente; a conexão só "lembrava" da última.
- **Consequências:** salas presas até o limite de 12 h. Um único IP conseguiria esgotar o limite de 2.000 salas (estimativa pelo código; não executado como ataque), e ninguém mais criaria salas.
- **Correção:** um pedido de entrada por vez em cada conexão (`oneAtATime`); o pedido que chega enquanto outro está em andamento é recusado com "Seu pedido anterior ainda está em andamento".
- **Resultado:** `entry-safety.integration.test.ts` (2 testes) falhava antes e passa depois. O script da auditoria passou de 3 salas criadas para 1.

## KZ-002 · Queda durante a entrada cria jogador fantasma "online"

- **Gravidade:** ALTO · **Tipo:** comprovada
- **Arquivo:** `backend/src/realtime/socketServer.ts` (função `enter`)
- **Como reproduzir:** entrar com perfil e fechar a conexão enquanto o servidor consulta o perfil. Antes: 3 de 4 jogadores ficavam "online" para sempre.
- **Causa raiz:** a queda era processada antes de a entrada terminar, quando a conexão ainda não estava ligada a nenhuma sala. Ao terminar, ninguém conferia se a conexão ainda existia, e o prazo de reconexão nunca começava.
- **Consequências:** o fantasma ocupava vaga e apelido ("apelido em uso" para quem tentava de novo), recebia a vez, segurava votações até o tempo acabar e impedia a limpeza da sala.
- **Correção:** se a conexão caiu durante a entrada, o servidor trata como queda normal (`manager.disconnect`), com o prazo de reconexão de sempre.
- **Resultado:** 2 testes em `entry-safety.integration.test.ts` falhavam antes e passam depois. Script da auditoria: 0 fantasmas, e quem caiu sai da sala após o prazo.

## KZ-003 · Reinício no meio da votação decide a partida com quem já votou

- **Gravidade:** ALTO · **Tipo:** comprovada
- **Arquivos:** `backend/src/domain/game/GameEngine.ts` (`allConnectedVoted`, `allConnectedReady`), `backend/src/services/RoomManager.ts` (`loadRoom`)
- **Como reproduzir:** 5 jogadores, 1 vota, o servidor reinicia, quem votou volta primeiro. Antes: a votação fechava na hora ("o espião venceu, acusação errada").
- **Causa raiz:** depois de um reinício todos voltam desconectados; a regra "fecha quando todos os conectados votaram" passava a valer para uma pessoa só.
- **Consequências:** todo envio ao `main` reinicia o servidor no Render; uma atualização no meio de uma votação podia decidir a partida. O mesmo acontecia na fase de revelação.
- **Correção:** a sala restaurada ganha `holdUntil` (20 s). Até lá, quem ainda está voltando continua contando para "todos votaram" e "todos prontos". Ao fim da espera, o servidor reavalia; o prazo da votação continua valendo.
- **Resultado:** 3 testes em `engine.test.ts` (2 falhavam antes) e 1 em `restart.integration.test.ts` (falhava antes). Script da auditoria: a votação continua aberta depois do reinício.

## KZ-009 · Conexão de reserva (polling) respondia 404

- **Gravidade:** ALTO · **Tipo:** comprovada (descoberta na etapa de correção, ao testar o KZ-004)
- **Arquivo:** `backend/src/server.ts`
- **Como reproduzir:** `GET /socket.io/?EIO=4&transport=polling` respondia `404 Rota não encontrada`, inclusive em produção.
- **Causa raiz:** o Express era registrado como ouvinte de requisições depois do Socket.IO e respondia 404 também no caminho `/socket.io/`.
- **Consequências:** o jogo tenta WebSocket e, se falhar, usa polling. Em redes que bloqueiam WebSocket (algumas escolas, empresas e operadoras), o jogador nunca conectava.
- **Correção:** o ouvinte do Express ignora o caminho `/socket.io/`.
- **Resultado:** 2 testes em `transport.integration.test.ts` (resposta 200 e sala criada só com polling).

## KZ-004 · Tempo real aceitava conexões de qualquer site

- **Gravidade:** MÉDIO · **Tipo:** comprovada
- **Arquivo:** `backend/src/realtime/socketServer.ts`
- **Como reproduzir:** conectar por WebSocket com `Origin: https://site-malicioso.example`. Antes: conectava e criava sala.
- **Causa raiz:** a opção `cors` do Socket.IO só vale para o polling; o WebSocket não confere a origem.
- **Consequências:** sessões não podiam ser roubadas (o acesso é por token, não por cookie), mas outro site podia usar os visitantes dele para abusar do jogo, por exemplo criando salas sem esbarrar no limite por IP.
- **Correção:** `allowRequest` confere o `Origin` contra `CORS_ORIGINS`. Sem `Origin` (clientes que não são navegadores) continua aceito, porque esse caso não serve para o abuso.
- **Resultado:** 3 testes em `transport.integration.test.ts`. Outro site recebe 403 no polling e erro no WebSocket.
- **Atenção na publicação:** visualizações de teste da Vercel (`kaizze-<hash>.vercel.app`) deixam de conectar ao servidor de produção, a menos que entrem em `CORS_ORIGINS`. Um domínio próprio novo também precisa entrar lá.

## KZ-005 · Sala encerrada após 12 h sumia sem aviso

- **Gravidade:** BAIXO · **Tipo:** vista no código
- **Arquivo:** `backend/src/services/RoomManager.ts` (`sweep`)
- **Causa raiz:** a limpeza apagava a sala sem desligar quem ainda estava nela; as ações seguintes respondiam "sala não encontrada".
- **Correção:** antes de apagar, cada jogador conectado recebe `room:kicked` com a explicação.
- **Resultado:** teste "quem ainda está na sala recebe um aviso" em `transport.integration.test.ts`.

## KZ-006 · Teste de saúde escondia o motivo da queda do banco

- **Gravidade:** BAIXO · **Tipo:** comprovada (o banco local caiu durante a auditoria e o servidor só dizia "down")
- **Arquivo:** `backend/src/persistence/prisma.ts` (`prismaHealth`)
- **Correção:** registra o erro no log, no máximo uma vez por minuto.
- **Resultado:** `health.test.ts`.

## KZ-007 · Documentação contraditória sobre `TRUST_PROXY`

- **Gravidade:** BAIXO · **Tipo:** vista no código
- **Arquivo:** `docs/DEPLOY.md` dizia `1`; `render.yaml` e `docs/OPERATIONS.md` usam `3`.
- **Consequências:** seguir o guia antigo faria todos os jogadores parecerem um IP só, e os limites por IP valeriam para todo mundo junto.
- **Correção:** `DEPLOY.md` agora indica `3` e explica como conferir pelo `/health`. A frase que dizia que as salas se perdem num reinício também foi corrigida (elas são gravadas no banco).

## KZ-008 · CI sem `npm audit` e sem o e2e de League of Legends

- **Gravidade:** BAIXO · **Tipo:** vista no código
- **Arquivo:** `.github/workflows/ci.yml`
- **Correção:** novo passo `npm audit --omit=dev --audit-level=high` e passo `node scripts/e2e-lol.mjs`.
