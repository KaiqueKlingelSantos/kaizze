# Relatório de qualidade — KAIZZE · 04/12/2026

Auditoria em duas etapas: diagnóstico sem alterar o projeto, depois correções
autorizadas. Cada falha está detalhada em `BUGS.md`; a parte de segurança em
`SECURITY_AUDIT.md`; como rodar os testes em `TESTING.md`.

## 1. Diagnóstico geral

O KAIZZE já tinha uma base sólida: servidor autoritativo, estado público montado
por lista de permissão, validação estrita de tudo o que chega e boa cobertura de
testes. Nenhuma falha crítica de segurança ou de sigilo foi encontrada.

Os problemas reais estavam nas bordas do multiplayer, em situações que os testes
existentes não cobriam: conexão caindo no meio da entrada, pedidos repetidos e o
servidor reiniciando no meio da votação. Durante a correção apareceu mais uma
falha de conexão: o modo de reserva sem WebSocket nunca funcionou.

## 2. Quantidade e 3. gravidade

| Gravidade | Encontradas | Corrigidas |
| --- | --- | --- |
| CRÍTICO | 0 | — |
| ALTO | 4 (KZ-001, KZ-002, KZ-003, KZ-009) | 4 |
| MÉDIO | 1 (KZ-004) | 1 |
| BAIXO | 4 (KZ-005 a KZ-008) | 4 |
| **Total** | **9** | **9** |

São 6 comprovadas por reprodução antes da correção e 3 identificadas lendo o
código (KZ-005, KZ-007 e KZ-008). A KZ-005 ganhou um teste que falhava antes da
correção.

## 4. Site (frontend)

- 6 aparelhos simulados (celular 360 px, iPhone 13, Pixel 7, iPad, notebook 1280, desktop 1920) × 8 páginas: **0 erros no console, 0 rolagem horizontal**.
- Mesa 2D e 3D no celular, tablet e notebook: sem sobreposições que impeçam o jogo.
- Ligar e desligar a mesa 3D 12 vezes: memória estável (sobe só na primeira carga do 3D e depois fica plana). Sem vazamento de contexto WebGL.
- Página inexistente: o site publicado responde 404 com a página do jogo.
- Nenhuma falha de frontend encontrada; a proteção contra clique duplo nos botões de entrar já existia.

## 5. Servidor (backend)

- KZ-002: queda durante a entrada criava jogador fantasma "online".
- KZ-009: o Express respondia 404 no caminho do Socket.IO.
- KZ-005: sala encerrada após 12 h sem aviso.
- KZ-006: falha do banco sem registro do motivo.

## 6. Multiplayer

Os 15 cenários pedidos foram simulados com clientes reais contra o servidor local:
criar, entrar, entradas simultâneas, saída, queda do anfitrião (outro assume em
20 s no lobby), recarregar a página, queda e reconexão, início, distribuição de
papéis, turnos, perguntas, votação, encerramento e nova partida.

- O estado público é **idêntico para todos** os jogadores (comparado na revelação e no resultado).
- Informação privada protegida: o espião não recebe o local por nenhum evento.
- Sem duplicidade: responder duas vezes é recusado; uma segunda aba com a mesma sessão derruba a primeira, sem duplicar o jogador.
- Falhas encontradas: KZ-001, KZ-002 e KZ-003, todas corrigidas.

## 7. Vulnerabilidades

KZ-004 (origem do tempo real) e KZ-001 (abuso por pedidos simultâneos),
corrigidas. Riscos aceitos estão em `SECURITY_AUDIT.md`.

## 8. Desempenho

- Primeira carga: ~160 kB compactados (React 57, motion 40, app 44, CSS 16).
- A tela da sala é baixada à parte (62 kB). A mesa 3D (154 kB) só é baixada por quem a liga.
- O servidor guarda as salas em memória e grava no banco em lote a cada 1,5 s; não há consulta lenta no caminho de uma jogada.
- Não houve teste de carga em produção (não autorizado). Também não deu para medir quadros por segundo em celular de verdade.

## 9 e 10. Testes executados

| Verificação | Antes | Depois |
| --- | --- | --- |
| Tipos e lint | ✅ | ✅ |
| Testes automáticos | ✅ 217 de 217 | ✅ 233 de 233 (16 novos) |
| `npm audit` | ✅ 0 vulnerabilidades | ✅ 0 vulnerabilidades |
| Build | ✅ | ✅ |
| Ponta a ponta (3 roteiros) | ✅ 3 de 3 | ✅ 3 de 3 |
| Cenários multiplayer da auditoria | ❌ 29 de 34 | ✅ 34 de 34 |
| Reinício durante a votação | ❌ decidia com 1 voto de 5 | ✅ votação continua aberta |
| Polling sem WebSocket | ❌ 404 | ✅ 200, sala criada |
| Conexão vinda de outro site | ❌ aceita | ✅ recusada (403 / erro) |
| Varredura de telas (48 páginas) | ✅ | (sem mudança no site) |

Os scripts da auditoria (cenários, reinício e varredura de telas) rodaram fora do
repositório. Os casos que falhavam viraram testes automáticos do projeto.

## 11. Correções

| Commit | Falhas |
| --- | --- |
| `fix(salas): entrada segura contra quedas e pedidos repetidos` | KZ-001, KZ-002 |
| `fix(partida): reinício no meio da votação não decide a partida` | KZ-003 |
| `fix(conexão): polling de reserva, origem do tempo real e avisos` | KZ-004 a KZ-009 |

## 12. Pendências

- Testar em Firefox, Safari e Edge de verdade e em celulares físicos (aqui só havia Chromium).
- Medir a fluidez da mesa 3D num celular de verdade.
- Teste de carga, com autorização e fora do horário de jogo.
- Atualizações grandes de dependências (React 19, Express 5, Prisma 6+), sem urgência.
- Ao publicar: as visualizações de teste da Vercel deixam de conectar ao servidor de produção (KZ-004), a menos que entrem em `CORS_ORIGINS`.

## 13. Prontidão para produção

**Pronto.** As falhas que podiam estragar uma partida real (fantasmas, salas
órfãs, votação decidida por um reinício, jogadores sem WebSocket sem conseguir
entrar) estão corrigidas e cobertas por testes.

| Área | Antes | Depois |
| --- | --- | --- |
| Estabilidade | 8 | 9 |
| Qualidade de código | 8,5 | 8,5 |
| Segurança | 7,5 | 8,5 |
| Performance | 8,5 | 8,5 |
| Multiplayer | 7 | 9 |
| Responsividade | 9 | 9 |
| Confiabilidade geral | 7,5 | 9 |

As notas de depois não chegam a 10 pelas pendências acima: navegadores e
celulares reais não testados e nenhum teste de carga.
