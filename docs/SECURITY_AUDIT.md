# Auditoria de segurança — 04/12/2026

Escopo: código do repositório, servidor e site rodando **localmente**, e
leituras simples no site publicado (cabeçalhos e página 404). Nenhum ataque foi
feito contra produção ou contra terceiros, e nenhum teste de carga foi rodado.
Referência: OWASP Top 10 e OWASP ASVS (nível 1), no que se aplica a um jogo
sem contas com senha. As regras permanentes de segurança estão em `SECURITY.md`.

## Resultado

| Área | Verificação | Resultado |
| --- | --- | --- |
| Sigilo do jogo | O espião nunca recebe o local; o estado público não tem local, papéis nem votos antes do resultado | ✅ código (lista de permissão no `serializer`) e comportamento (todos os payloads recebidos auditados) |
| Controle de acesso | Expulsar, encerrar, configurar e iniciar só pelo anfitrião; perguntar só na sua vez; palpite só do espião | ✅ testado |
| Sessão | Retomar a vaga de outro jogador só com o `playerId` | ✅ recusado (token de 32 bytes, hash SHA-256, comparação em tempo constante) |
| Manipulação de dados | Campos extras (`isHost`), regras fora do limite, placar | ✅ recusados (Zod `.strict()`, revalidação no servidor) |
| Entrada no meio da partida | Entrar com a partida em andamento | ✅ recusado |
| XSS | HTML no apelido e no chat | ✅ apelido recusado; o React escapa todo texto; não há `dangerouslySetInnerHTML`; CSP sem `unsafe-inline` em scripts |
| SQL injection | Consultas | ✅ só Prisma com parâmetros; nenhum SQL montado com texto do usuário |
| CSRF | API e tempo real | ✅ não se aplica a cookies (não há cookie de sessão; o token vai no cabeçalho). O tempo real aceitava outros sites: corrigido (KZ-004) |
| Origem do tempo real | WebSocket aberto por outro site | ❌ → ✅ corrigido (KZ-004) |
| Abuso de API | Pedidos simultâneos deixando salas órfãs | ❌ → ✅ corrigido (KZ-001) |
| Limites | Rate limit por conexão e por IP; 16 KB por mensagem; 10 KB por corpo HTTP | ✅ testado (mensagem de 40 KB derruba a conexão) |
| Segredos | `.env` fora do Git; nenhuma senha ou token no histórico | ✅ `git ls-files` e busca no histórico |
| Dependências | `npm audit` (produção e desenvolvimento) | ✅ 0 vulnerabilidades. O CI agora falha com vulnerabilidade alta ou crítica (KZ-008) |
| Cabeçalhos no site publicado | CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` | ✅ conferidos em `kaizze.vercel.app` |
| IP real atrás do proxy | `X-Forwarded-For` inventado pelo cliente | ✅ ignorado (`clientIp` usa só as entradas dos proxies de confiança). Documentação corrigida (KZ-007) |

## Achados de segurança

- **KZ-004 (MÉDIO, corrigido):** o Socket.IO só aplicava o CORS ao polling. Um
  site qualquer abria WebSocket com o servidor e criava salas pelo navegador
  dos visitantes dele. Não havia roubo de sessão, porque o acesso é por token
  guardado no próprio site do jogo, mas era um amplificador de abuso que
  driblava o limite por IP. Agora `allowRequest` confere o `Origin`.
- **KZ-001 (ALTO, corrigido):** pedidos simultâneos de criar sala deixavam salas
  órfãs por até 12 h, o bastante para esgotar o limite de salas a partir de um
  IP. Agora há um pedido de entrada por vez em cada conexão.

Detalhes de reprodução, causa e correção: `BUGS.md`.

## Riscos que continuam (aceitos ou fora do escopo)

- **Token do perfil no `localStorage`:** se um dia houver XSS, o código de
  recuperação poderia ser lido. Mitigado por CSP rígida e por não haver HTML
  vindo do usuário. Mudar para cookie `HttpOnly` exigiria proteção CSRF; fica
  para quando houver contas de verdade.
- **Limite global de salas (2.000):** com o KZ-001 corrigido, cada conexão
  ocupa no máximo uma sala e há até 20 conexões por IP. Uma rede grande de IPs
  ainda poderia lotar o servidor; a mitigação seria um limite de salas por IP
  ou um desafio anti-robô, se isso aparecer na prática.
- **Dependências desatualizadas:** React 18, Express 4 e Prisma 5 têm versões
  maiores novas, mas sem vulnerabilidades conhecidas. Atualizar é manutenção
  planejada, não correção de segurança.
- **Não testado:** teste de carga e ataques de negação de serviço em produção
  (não autorizados), e navegadores reais além do Chromium.
