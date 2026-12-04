# Segurança

## Princípio central

**O servidor é a autoridade.** O cliente apenas pede ações; o servidor decide se são válidas e qual é o novo estado. Nenhuma informação secreta é enviada a quem não deve vê-la.

## Sigilo dos papéis

| Medida | Onde |
| --- | --- |
| Sorteio de local e espiões com `crypto.randomInt` | `GameEngine.startMatch` |
| Estado público montado por **lista de permissão** campo a campo — novos campos internos nunca vazam por acidente | `serializer.toPublicState` |
| Local, espiões e votos individuais só entram no estado público após o resultado | `serializer` |
| Papel privado emitido para `io.to(socketId)` do próprio jogador, nunca para o canal da sala | `createBroadcaster.privateRole` |
| Lista de locais possíveis é pública por design (todos precisam dela) e é idêntica para espiões e investigadores | — |

Testes que garantem isso:

- `engine.test.ts › sigilo` — o estado público não contém local, funções nem ids de espiões.
- `socket.integration.test.ts` — audita **todos** os payloads recebidos pelo socket do espião durante a partida e falha se o local aparecer fora da lista pública; verifica que nenhum investigador recebe um papel de espião.
- `scripts/e2e.mjs` — confere que o nome do local não está no DOM do espião.

## Validação de eventos

- Todo evento exige ack; eventos sem callback são ignorados.
- Payloads validados com Zod `.strict()` (campos extras → `invalid_payload`). Exemplo: tentar enviar `isHost: true` ao entrar é rejeitado.
- Permissões verificadas no motor: anfitrião (configurar, iniciar, expulsar, encerrar), vez (perguntar, passar), participação, fase, alvo válido, voto único, espião (palpite).
- Configurações revalidadas no servidor (limites, categorias existentes, espiões ≤ máximo, limite ≥ jogadores presentes).

## Sessões e acesso às salas

- Token de sessão de 32 bytes aleatórios; armazenado só como hash SHA-256; comparação em tempo constante.
- `playerId` sozinho não dá acesso — teste "não permite sequestrar a sessão de outro jogador".
- Códigos de sala: 6 caracteres de um alfabeto de 31 (~887 milhões de combinações) + rate limit de entrada (6 tentativas, recarga de 1 a cada 5 s) torna força bruta impraticável.
- Não é possível entrar numa partida em andamento; salas têm limite de jogadores.
- Perfis: token Bearer aleatório, hash no banco. Preparado para autenticação real (modelo `User`).

## Rate limiting e anti-spam

| Alvo | Limite |
| --- | --- |
| Ações de jogo (por socket) | rajada 12, recarga 4/s |
| Entrar/criar/retomar sala (por socket) | rajada 6, recarga 0,2/s; um pedido por vez (KZ-001) |
| Chat (por socket) | rajada 5, recarga 0,5/s; máx. 240 caracteres |
| Conexões por IP | 20 (configurável) |
| API REST | 120 req/min por IP; criação de perfil 20/h |
| Tamanho de mensagem Socket.IO | 16 KB; corpo HTTP 10 KB |
| Salas por servidor | 2000 (configurável) |

## Sanitização

- Apelidos e chat: normalização NFC, remoção de caracteres de controle, de largura zero e de direção bidi, colapso de espaços.
- Apelidos restritos a letras, números, espaço, `.`, `_`, `-`.
- O React escapa todo texto renderizado; não há `dangerouslySetInnerHTML`.

## HTTP

- Helmet (CSP padrão, `nosniff`, HSTS etc.), `x-powered-by` desativado.
- CORS e Socket.IO limitados a `CORS_ORIGINS`. O CORS sozinho não protege o WebSocket; por isso o Socket.IO também confere o cabeçalho `Origin` no `allowRequest` (pedidos de outro site recebem 403). Ver `docs/SECURITY_AUDIT.md`, KZ-004.
- Logs com redação de `authorization`, cookies e tokens.
- `TRUST_PROXY` configurável para obter o IP real atrás de proxies sem permitir falsificação de `X-Forwarded-For` quando não há proxy.

## Recomendações de produção

- Sirva tudo por HTTPS (Vercel/Render fazem isso automaticamente).
- Mantenha `CORS_ORIGINS` apenas com seus domínios.
- Use uma senha forte no banco e não exponha a porta do PostgreSQL publicamente.
- Rode `npm audit` periodicamente.
