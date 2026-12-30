# KAIZZE — auditoria de evolução · 29/12/2026

Auditoria feita antes de mudar qualquer coisa, em cima do commit `9e03c6c`.
Ela não repete o que já foi medido e corrigido em `QA_REPORT.md` (04/12,
multiplayer e segurança) e `AUDITORIA_PRODUTO.md` (08/12, celular, desempenho e
mesa); confere de novo o que podia ter piorado e cobre o que faltava: regras do
jogo, carga, progressão, painel e preparação comercial.

**Medido** = saiu de uma execução nesta data. **Lido no código** = conclusão da
leitura, sem execução. **Estimativa** = conta feita a partir do que foi medido,
sem confirmação no ambiente real.

## 1. Nota geral

Nota de julgamento, não de métrica. Serve para comparar áreas, não para
comparar com outros jogos.

| Área | Antes | Depois | Por quê |
| --- | --- | --- | --- |
| Multiplayer e segurança | 9 | 9 | Servidor autoritativo, sigilo por lista de permissão, limites por conexão e por IP. Nada novo encontrado. |
| Regras e equilíbrio | 7,5 | 8,5 | Uma brecha real na votação antecipada (G-01), corrigida. |
| Interface e celular | 8 | 8 | Medido em 08/12; nada piorou. Faltava dizer na tela o risco de acusar um inocente: corrigido. |
| Desempenho | 8,5 | 8,5 | Metas de carregamento atingidas no laboratório (seção 6). |
| Progressão e retenção | 4 | 4 | Só há desbloqueio de enfeites por contagem de partidas e vitórias. Proposta na seção 8B. |
| Operação | 5 | 5 | Servidor dorme, falta o e-mail de contato e a chave das métricas (configurações suas). |
| Preparação comercial | 2 | 2 | Nada de loja; proposta e exigências na seção 8C. |
| **Geral** | **6,5** | **6,7** | Pronto para jogar com amigos. **Não** está pronto para lançamento comercial (seção 9). |

## 2. Já funciona (validado, sem mudança)

Conferido no código e nos testes; nada reimplementado.

- **Autoridade do servidor:** o motor (`GameEngine.ts`) valida fase, vez,
  anfitrião e alvo em toda ação. O navegador nunca decide resultado, ponto ou
  enfeite.
- **Sigilo:** o estado público é montado campo a campo (`serializer.ts`). Local,
  espiões e votos individuais só aparecem com o resultado. O papel vai só para o
  socket do jogador.
- **Desistência não salva ninguém:** o histórico grava todos os que começaram a
  partida, inclusive quem saiu (`RoomManager.record`). Sair para fugir da
  derrota não funciona.
- **Ninguém fica de fora sem aviso:** o histórico da rodada aponta quem nunca
  foi perguntado depois de uma volta completa (`HistoryPanel.tsx`).
- **Sorteio justo do espião** com peso para quem foi espião há pouco, e locais
  recentes fora do sorteio.
- **Salas públicas:** quem chega sozinho vê as salas abertas em espera
  (`listPublic`). Corrige o que eu disse antes: não é só por código.
- **Reconexão, reinício do servidor, entrada simultânea:** cobertos por testes
  (KZ-001 a KZ-009).
- **Moderação:** filtro de palavrões no apelido e no chat, com troca de letras
  por números; o anfitrião pode remover jogadores.
- **Backups:** os últimos rodaram sem erro (28/12, medido no GitHub).
- **Dependências:** 0 vulnerabilidades (`npm audit`, medido).

## 3. Problemas encontrados

| # | Prioridade | Problema | Onde | Situação |
| --- | --- | --- | --- | --- |
| G-01 | P1 | Na votação antecipada, **um voto sozinho** decidia a partida. O espião convocava, votava num inocente e, se os outros não votassem a tempo, vencia. Medido: 1 voto de 6 encerrou com vitória do espião. | `GameEngine.closeVoting` | **Corrigido** |
| G-01b | P1 | Nenhuma tela dizia que acusar um inocente dá a vitória ao espião. | `VotingScreen`, `InvestigationScreen`, `Landing` | **Corrigido** |
| O-01 | P1 | O servidor dorme: primeira visita esperou **37 s** (medido hoje). O GitHub roda o "manter acordado" só 3 a 4 vezes por dia. | Render (plano grátis) | Sua decisão (custo) |
| O-02 | P1 | Política de privacidade sem e-mail de contato (LGPD pede um canal). | Vercel: `VITE_CONTACT_EMAIL` | Sua configuração |
| G-02 | P2 | Partida que acaba em segundos conta para estatísticas e enfeites. Uma pessoa com 3 abas consegue "fabricar" vitórias. Hoje vale só aparência; vira problema sério se houver níveis, missões ou patentes. | `RoomManager.record` | **Feito** em 30/12 (seção 8B, item 1) |
| O-03 | P2 | Leitura das métricas desligada (`METRICS_TOKEN` não existe no Render). | Render | Sua configuração |
| A-01 | P2 | Não há painel para ver as métricas: só pelo terminal. | — | **Feito** (`/admin`, seção 8A) |
| R-01 | P2 | Não há progressão além dos enfeites. | — | Nível e experiência feitos em 30/12; conquistas novas e missões pendentes (8B) |
| S-01 | P2 | Um único servidor, salas na memória. Aguenta o tamanho atual (seção 5), mas não cresce para várias máquinas sem mudança de arquitetura. | `RoomManager` | Só quando precisar (seção 5) |
| C-01 | P2 | O plano grátis da Vercel (Hobby) é para uso pessoal, não comercial. Ao vender itens, precisa de outro plano. | Vercel | Antes de vender |
| G-03 | P3 | Quem cai e volta no meio de uma votação não vota nela (entra na próxima). | `startVoting` | Documentado; baixo impacto |
| D-01 | P3 | Versões grandes novas de React, Express, Prisma e motion. Sem falha de segurança. | `package.json` | Uma de cada vez, depois |

**Nenhum P0** (segurança, perda de dados, partida travada).

## 4. Corrigido nesta etapa

| Arquivo | Problema | Solução | Teste | Resultado |
| --- | --- | --- | --- | --- |
| `backend/src/domain/game/GameEngine.ts` | G-01 | Na votação antecipada, a acusação só vale com **mais da metade dos votos de quem está votando** (quem caiu e não voltou deixa de contar). Sem maioria, a investigação continua com o tempo que restava. A votação final não muda. | 5 testes novos em `engine.test.ts` ("maioria na votação antecipada"); 2 deles falharam antes da correção | 135 de 135 no servidor (com banco) |
| `backend/test/engine.test.ts` | 2 testes antigos usavam votação antecipada decidida pela minoria | Um conta a maioria só entre quem ainda vota; o de pontos passou para a votação final, que mantém "vale o mais votado". O que cada um confere não mudou. | — | Passam |
| `VotingScreen.tsx`, `InvestigationScreen.tsx`, `Landing.tsx`, `GAME_RULES.md` | G-01b | Texto: "Só vale acusação com mais da metade dos votos. Se acusarem um inocente, o espião vence." | Testes do site (141) e os 4 roteiros ponta a ponta | Passam |
| `scripts/load-local.mjs` (novo) | Não havia teste de carga | Jogadores simulados jogando de verdade; recusa endereços que não sejam locais | Rodado em 10, 50, 100 e 500 | Seção 5 |

**Impacto no equilíbrio.** A mudança só afeta votações antecipadas em que o
mais votado teve metade dos votos ou menos. Antes, isso encerrava a partida;
agora a investigação segue. Quando a maioria concorda, nada muda. Quem perde a
jogada é o espião que contava com o voto solitário; investigadores também
perdem o "acerto solitário", então a regra vale igual para os dois lados.
Ainda não houve partida real com a regra nova: o teste com amigos é que vai
confirmar se ficou bom.

## 5. Carga (medido, servidor local)

Jogadores simulados em salas de 10, perguntando e respondendo em cadeia (uma
ação a cada 0,3 a 1,2 s por sala) e falando no chat a cada 8 a 15 s. Servidor de
produção (`NODE_ENV=production`) com PostgreSQL local, 60 s por rodada.
Servidor e jogadores na mesma máquina (4 núcleos), sem internet no meio.

| Jogadores | Salas | Pedidos | Resposta p50 / p95 / p99 | Outros veem a mudança p95 / p99 | CPU do servidor média / pico | Memória máx. | Erros |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 10 | 1 | 157 | 1,5 / 3,4 / 5,7 ms | 2,4 / 2,6 ms | 0,7% / 3% de 1 núcleo | 101 MB | 0 |
| 50 | 5 | 771 | 1,2 / 3,6 / 6,2 ms | 1,9 / 2,9 ms | 3,2% / 13% | 137 MB | 0 |
| 100 | 10 | 1.538 | 1,0 / 2,5 / 5,4 ms | 1,6 / 3,2 ms | 5,9% / 19% | 150 MB | 0 |
| 500 | 50 | 7.304 | 0,8 / 4,3 / 38 ms | 4,1 / 37 ms | 25,7% / 71% | 245 MB | 0 |

**O que isso quer dizer.**

- O código aguenta 500 jogadores simultâneos numa máquina com folga de CPU e
  memória, com respostas abaixo de 40 ms em 99% dos casos (medido).
- **No Render grátis é outra conta (estimativa).** O plano grátis tem uma fração
  pequena de um núcleo (0,1 de CPU no anúncio do Render; confira) e 512 MB. Pelos
  picos medidos, perto de **50 jogadores** ao mesmo tempo já passam do que ele
  entrega, e as respostas ficariam lentas. O plano pago mais barato (0,5 de CPU)
  cobre algo perto de 100 a 200 com folga. Não foi medido no Render: rodar carga
  lá contraria a regra de não testar produção.
- **Latência real vem da rede, não do servidor.** O servidor está na Virgínia
  (EUA). Do Brasil, a ida e volta costuma ficar perto de 120 a 150 ms
  (estimativa). Num jogo de perguntas em voz alta isso não atrapalha.
- **Redis e filas não são necessários agora.** Só passam a fazer sentido com
  mais de um servidor ao mesmo tempo, o que só se justifica muito acima de 500
  jogadores simultâneos.

## 6. Desempenho do carregamento (medido)

Mesmo método de 08/12: Pixel 7 simulado, CPU 4× mais lenta, rede de 150 ms e
1,6 Mbps, mediana de 3 cargas, site local. Laboratório, não usuários reais.

| Página | LCP (meta < 2,5 s) | CLS (meta < 0,1) | TBT |
| --- | --- | --- | --- |
| `/` | 1,59 s | 0,019 | 128 ms |
| `/jogar` | 1,92 s | 0,032 | 148 ms |
| `/perfil` | 2,06 s | 0 | 79 ms |

O INP não foi medido de novo; em 08/12 o toque mais pesado (trocar de
personagem) levava 168 ms.

## 7. Infraestrutura e custos

| Serviço | Hoje | Risco | Custo para resolver (estimativa; confira os preços) |
| --- | --- | --- | --- |
| Render (servidor) | Grátis, Virgínia | Dorme e acorda em 37 s; pouca CPU | Plano Starter, ~US$ 7/mês |
| Supabase (banco) | Grátis | 500 MB; projetos parados por uma semana são pausados (o "manter acordado" já consulta o banco) | Pro, ~US$ 25/mês, quando o banco crescer |
| Vercel (site) | Hobby, grátis | Uso comercial não é permitido nesse plano | Pro, ~US$ 20/mês por pessoa, antes de vender |
| Domínio próprio | Não tem | `kaizze.vercel.app` passa menos confiança numa loja | ~R$ 40/ano (.com.br) |
| Backup | Diário pelo GitHub | Sem teste de restauração recente | — |

## 8. Propostas que precisam da sua aprovação

Nada disto foi implementado: cada uma mexe em regra de jogo, cria tabela no
banco ou tem implicação legal.

### 8A. Painel do administrador (aprovado e feito em 29/12/2026)

- **Página `/admin` no site**, fora dos buscadores. Você digita a chave das
  métricas; ela fica só naquela aba e nunca vai para o código. Sem a chave a
  página não mostra nada; quem protege os dados é o servidor, que recusa
  qualquer pedido sem a chave certa.
- **Mostra:** perfis criados, salas, partidas iniciadas e concluídas, abandono
  (partidas encerradas sem resultado ÷ iniciadas), retenção D1/D7/D30,
  aparelhos, por dia e no período.
- **Novos contadores, sem dado pessoal e sem tabela nova:** perfis ativos no dia
  (+1 na primeira visita do dia, como a retenção já faz), erros do navegador
  por dia e uso de cada enfeite. Disponibilidade vem de um monitor externo,
  porque o servidor não consegue contar o tempo em que esteve fora do ar.
- **Precisa:** a chave `METRICS_TOKEN` no Render e uma linha nova na política de
  privacidade sobre os novos contadores.

### 8B. Progressão

O KAIZZE é jogado entre amigos: a progressão deve premiar jogar bem e jogar
junto, não moer partidas.

1. **Regra contra partida "fabricada" (G-02), antes de tudo.** Uma partida só
   conta para estatística, nível e missão se a investigação durou pelo menos
   60 s **ou** teve pelo menos 3 perguntas. O palpite certo do espião em 20 s
   continua valendo a vitória na sala, só não soma no perfil.
2. **Nível com experiência**, calculado no servidor a partir das estatísticas
   que já existem, sem tabela nova: 10 por partida concluída, +15 por vitória,
   +10 extra por vitória como espião. Barra de progresso no perfil e "+25 de
   experiência" no resultado. Os enfeites atuais viram recompensas de nível e de
   conquista.
3. **Conquistas** com barra de progresso: as atuais (partidas, vitórias de cada
   lado) e novas que pedem contadores a mais no perfil (migração que só
   acrescenta colunas): votar no espião certo, acertar o local na última
   chance, 3 vitórias seguidas.
4. **Missões diárias e semanais** (tabela nova): objetivos que melhoram a
   partida para todos, como "termine 3 partidas", "vote no espião certo",
   "pergunte a quem ainda não foi perguntado". Recompensa só cosmética. Nada de
   "vença X vezes" como única missão: incentiva brigar e sair da sala.
5. **Patentes e temporadas: não agora.** Os perfis são de convidado, sem login:
   é fácil criar outra conta e jogar com abas próprias. Ranking só depois de
   contas de verdade e de volume de jogadores. Uma "temporada" pode existir
   antes como coleção de enfeites por tempo limitado, sem classificação.

### 8C. Loja de cosméticos (gratuito para jogar)

**Base técnica pronta no código:** os enfeites já são validados no servidor
(`sanitizeCosmetics`), exatamente onde entra "está no inventário".

- **Tabelas:** catálogo (`CosmeticItem`), inventário (`InventoryItem`, com
  origem: progresso, evento ou compra), pedidos (`Purchase`) e eventos do
  meio de pagamento (`PaymentEvent`, para não processar o mesmo aviso duas
  vezes).
- **Fluxo:** o servidor cria o pedido → o jogador paga no checkout do meio de
  pagamento (Pix ou cartão) → o meio de pagamento avisa o servidor (webhook com
  assinatura) → o servidor confere a assinatura e o valor e libera o item numa
  transação. O navegador nunca libera item.
- **Sem vantagem de jogo:** só aparência.

**O que precisa existir antes de vender (não é código):**

- **Conta de verdade.** Hoje o perfil é de convidado: se a pessoa limpar o
  navegador e não tiver o código de recuperação, perde o que comprou. Precisa
  de login (por exemplo, link por e-mail).
- **CNPJ ou MEI** e conta num meio de pagamento brasileiro com Pix.
- **Termos de compra:** direito de arrependimento de 7 dias (Código de Defesa do
  Consumidor, art. 49), reembolso, o que acontece com o item no estorno, canal de
  suporte.
- **Tributos:** emissão de nota e o enquadramento da venda de item digital.
  Confirme com um contador.
- **LGPD:** seção nova na política de privacidade. Dados de cartão ficam só no
  meio de pagamento, nunca no KAIZZE.
- **Plano da Vercel** que permita uso comercial (seção 7).

## 9. Riscos de produção e pendências

1. O servidor dorme (O-01): o maior risco para quem chega pela divulgação.
2. Sem e-mail de contato (O-02) e sem leitura das métricas (O-03).
3. A regra nova da votação antecipada ainda não foi jogada por pessoas.
4. Nenhum teste em celular de verdade: só simulado.
5. Plano grátis do Render: perto de 50 jogadores simultâneos já deve ficar
   lento (estimativa).
6. Um servidor só: se ele cair, as salas voltam pelo banco (KZ-003), mas
   ninguém joga enquanto ele reinicia.

## 10. Próximas prioridades

1. Suas configurações: servidor acordado, e-mail de contato, chave das métricas.
2. Teste com amigos, já com a regra nova da votação.
3. ~~Painel do administrador (8A)~~ feito em 29/12.
4. ~~Regra contra partida "fabricada" + nível (8B, itens 1 e 2)~~ feito em 30/12. Conquistas novas (item 3) feitas em 30/12, com 4 colunas novas no perfil.
5. ~~Missões (8B, item 4)~~ feitas em 30/12 (tabela `ProfileMission`).
6. Contas e, só depois, a loja (8C).
