# Auditoria de produto — KAIZZE · 08/12/2026

Auditoria feita antes de qualquer mudança, em cima do commit `889b942`. Ela
complementa a auditoria de qualidade de 04/12 (`QA_REPORT.md`), que já cobriu o
multiplayer e a segurança e corrigiu as 9 falhas que encontrou. Aqui o foco é o
que ela não mediu: o celular, o tempo de resposta aos toques, o peso do
carregamento e a mesa.

## Como foi medido

- **Laboratório, não aparelho real.** Chromium do Playwright simulando um Pixel 7
  (412×915), com a CPU 4× mais lenta e rede "4G lenta" (150 ms de latência,
  1,6 Mbps). É o mesmo perfil que o Lighthouse usa no celular. Mediana de 3
  carregamentos. O Lighthouse em si não pôde ser instalado neste ambiente.
- **Tempo de resposta (INP).** Medido com a Event Timing API em toques reais na
  página. É o tempo do toque até a tela mudar.
- **Telas de 320 px.** Varredura com toque, 10 jogadores na sala e uma partida
  de verdade contra o servidor local.
- **3D.** Só existe renderização por software aqui (sem placa de vídeo). Os
  números de quadros por segundo da mesa servem para comparar antes e depois,
  não para prever um celular.

Os números marcados **medido** vieram dessas execuções. Os marcados **lido no
código** são conclusões da leitura, sem medição.

## Resumo

| Área | Situação |
| --- | --- |
| Segurança | 0 vulnerabilidades (`npm audit`), helmet, limites de pedidos no HTTP e no tempo real, validação estrita (Zod `.strict()`), tokens guardados só como hash. Enfeites validados no servidor contra o progresso do perfil. |
| Multiplayer | Servidor autoritativo, estado público por lista de permissão, reconexão sem duplicar jogador, salas sobrevivem a reinício. 34 de 34 cenários na auditoria anterior. Nada novo encontrado. |
| Carregamento | Página inicial: **186 kB transferidos, LCP 1,8 s, CLS 0,02** (medido). `/jogar`: **LCP 2,9 s**, acima da meta de 2,5 s (medido). |
| Resposta aos toques | Trocar de personagem: **432 ms** (medido), acima da meta de 200 ms. Digitar o apelido: 32 a 96 ms por tecla (medido). |
| Celular 320 px | **0 px de rolagem lateral** em todas as telas (medido). Mesa 2D com 8 jogadores: bonecos sobrepostos e nomes cortados na borda (medido, captura). |
| Toque | Botões de ícone menores que 44 px: som 32, remover 32, anotação na mesa 2D 24 (medido). |
| 3D | O three.js só baixa quando alguém liga o 3D. Para quando a aba fica escondida ou a mesa sai da tela. Qualidade adaptativa desde `889b942`. |
| Métricas de uso | Não existem. Há só o relatório de erros do navegador. |
| Preparação comercial | Os enfeites (moldura, adesivo, título) já são validados no servidor e servem de base para um inventário. Não há catálogo, inventário nem compras. |

**Nenhum problema P0** (segurança, perda de dados, partida travada) foi
encontrado nesta auditoria.

## Problemas encontrados

### P1 — Alto

| # | Problema | Onde | Impacto para o jogador | Solução | Risco de regressão |
| --- | --- | --- | --- | --- | --- |
| P1-01 | Trocar de personagem leva 432 ms (medido). Cada troca redesenha os 18 retratos e refaz as animações de todos. | `IdentityForm.tsx` (grade de personagens) | No celular, o toque parece travado na primeira tela que todo mundo usa. | Cada quadradinho vira um componente memorizado: na troca, só o antigo e o novo se redesenham. | Baixo |
| P1-02 | A tela da sala e a de entrar assinam o estado inteiro do jogo (`useGame()` sem seletor). Chat, reação ou contagem de online redesenham a tela da partida toda (lido no código). | `pages/Room.tsx`, `pages/Play.tsx` | Engasgos durante a partida, mais fortes com sala cheia e chat ativo. | Seletores com comparação rasa: a tela só redesenha quando muda o que ela usa. | Baixo |
| P1-03 | Mesa 2D em 320 a 390 px com 7 ou mais jogadores: bonecos sobrepostos e nomes cortados na borda (medido). | `TableScene.tsx` | No celular pequeno não dá para ler quem é quem nem tocar no nome certo. | Mesa mais alta que larga no celular, bonecos espalhados na vertical e nomes presos dentro da tela. | Médio (mexe na mesa, conferir de 320 a 1920) |
| P1-04 | O palco 3D (escolha e sala) liga sozinho em celulares com placa de vídeo. | `stage3d.ts` | Bateria e aquecimento numa tela onde o 2D já basta. Contraria a prioridade do celular. | No celular (toque como entrada principal), começa em 2D. O botão "3D" continua ligando. | Baixo |
| P1-05 | `/jogar` com LCP de 2,9 s na 4G lenta (medido). A página espera baixar em sequência o código da tela e um pedaço com o validador (Zod, 32 kB compactados). | `Play.tsx`, `IdentityForm.tsx`, `useIdentity` | Quem abre o site no celular espera mais na tela de entrar. | Validar apelido e código com funções pequenas, sem Zod, na tela de entrar (o servidor continua validando tudo). Baixar a tela de entrar em segundo plano quando a inicial termina de carregar. | Baixo |
| P1-06 | Alvos de toque pequenos: som 32×32, remover jogador 32×32, anotação na mesa 2D 24×24, botão 3D com 32 de altura (medido). | `AppHeader`, `WaitingRoom`, `TableScene`, `Stage3DSlot` | Toques errados, principalmente com uma mão. | Área de toque de 44 px por um pseudo-elemento, sem mudar o desenho. | Baixo |

### P2 — Médio

| # | Problema | Onde | Impacto | Solução | Risco |
| --- | --- | --- | --- | --- | --- |
| P2-01 | O cronômetro redesenha 4 vezes por segundo, mas mostra segundos (lido no código). | `useCountdown.ts` (7 telas usam) | Trabalho dobrado na mesa durante a partida. | Atualizar só quando muda o segundo. | Baixo |
| P2-02 | No holofote da mesa 2D, todos os outros jogadores animam `filter` (saturação e brilho) (lido no código). | `TableScene.tsx` | `filter` redesenha a cada quadro: engasgo no celular toda vez que alguém pergunta. | Animar só a opacidade e a escala. | Baixo |
| P2-03 | O retrato grande e a grade usam o mesmo `id` de recorte SVG (`av-<id>`) (lido no código). | `brand/Avatar.tsx` | HTML inválido. Um recorte pode pegar a forma errada se os dois forem diferentes. | `useId` por retrato. | Baixo |
| P2-04 | Mesa 3D com 9 ou 10 jogadores no celular: etiquetas amontoadas. | `Table3D.tsx` | Difícil ler os nomes na mesa 3D cheia. | Etiquetas menores e só o nome quando faltar espaço. | Médio |
| P2-05 | Sem métricas de uso (salas criadas, partidas concluídas, abandono, retenção). | — | Não dá para saber se uma mudança melhorou o jogo. | Plano na seção "Métricas" abaixo. Precisa de aprovação (cria tabela no banco). | — |

### P3 — Baixo

| # | Problema | Observação |
| --- | --- | --- |
| P3-01 | Dependências com versão grande nova: React 19, Express 5, Prisma 7, motion 12+, lucide 1.x. | Sem falha de segurança. Atualizar uma de cada vez, fora desta etapa. |
| P3-02 | As ilustrações animadas da página inicial animam partes de SVG (não acelerado pela placa de vídeo). | Já desligam no modo leve (aparelho fraco ou economia de dados) e com "reduzir movimento". |
| P3-03 | Fonte Archivo com eixo de largura: 90 kB (só o alfabeto latino). | O eixo de largura faz parte da identidade (títulos estreitos, botões). Manter. |

## Plano de execução

| Fase | O que entra | Situação |
| --- | --- | --- |
| 1 — Auditoria | Este documento | Feita |
| 2 — Correções críticas | Nenhum P0 encontrado | Nada a fazer |
| 3 — Performance | P1-01, P1-02, P1-05, P2-01, P2-02, P2-03 | Feita |
| 4 — UX e celular | P1-04, P1-06 | Feita |
| 5 — Mesa | P1-03 (mesa 2D no celular). P2-04 fica para depois | Feita (P2-04 pendente) |
| 6 — Métricas e comercial | Métricas implementadas (09/12). Comercial: plano abaixo, sem implementar | Comercial aguarda especificação |
| 7 — QA | Testes, build, ponta a ponta, varreduras de 320 px e Web Vitals antes e depois | Feita (resultados abaixo) |

## Resultados (medidos em 08/12/2026, servidor local)

Mesmo método da seção "Como foi medido": Playwright, Pixel 7, CPU 4× mais lenta,
rede de 150 ms e 1,6 Mbps, mediana de 3 cargas. É medição de laboratório, não de
usuários reais. O Lighthouse não pôde ser instalado neste ambiente.

| Medida | Antes | Depois |
| --- | --- | --- |
| `/` LCP / TBT | 1800 ms / 253 ms | 1592 ms / 146 ms |
| `/jogar` LCP / TBT | 2904 ms / 476 ms | 2624 ms / 389 ms |
| `/perfil` LCP / TBT | 2460 ms / 470 ms | 2212 ms / 405 ms |
| CLS (as três) | 0,019 / 0,015 / 0 | igual |
| Trocar de personagem (duração do toque) | 432 ms (294 ms de processamento) | 200 ms (67 ms) |
| Pedaço `useIdentity` compactado | 32 kB (com Zod) | 7,3 kB (sem Zod no site) |
| Mesa 2D em 320 px com 10 jogadores | bonecos sobrepostos, nomes cortados | 0 sobreposições, 0 nomes fora da tela |
| Rolagem lateral em 320 px | 0 | 0 |
| Toque 5 px fora do botão de som | não acertava | acerta |

Situação por problema:

- Resolvidos: P1-01, P1-02, P1-03, P1-04, P1-05, P1-06, P2-01, P2-02, P2-03.
- Ainda abertos (ver "Segunda rodada" abaixo): `/jogar` segue acima de 2,5 s de LCP nessa rede lenta com CPU
  4× mais lenta. O tempo total de bloqueio (TBT) segue perto de 400 ms em
  `/jogar` e `/perfil`; o maior peso é o código das animações (`motion`, 40 kB
  compactados). P2-04 (etiquetas da mesa 3D com 9 ou 10 jogadores) e P2-05
  (métricas) seguem pendentes.
- A medida de "INP~" do roteiro de Web Vitals toca o logo durante a carga e
  dispara uma navegação. Ficou em ~510 ms antes e depois e não representa um
  toque comum. Medido à parte, depois da carga, o mesmo toque leva 48 a 56 ms.

## Segunda rodada (08/12/2026)

| Medida | Depois da 1ª rodada | Agora |
| --- | --- | --- |
| `/` LCP / TBT | 1592 / 146 ms | 1508 / 108 ms |
| `/jogar` LCP / TBT | 2624 / 389 ms | 1880 / 251 ms |
| `/perfil` LCP / TBT | 2212 / 405 ms | 2056 / 215 ms |
| `/jogar` CLS | 0,015 | 0,034 (abaixo de 0,1; vem da troca da fonte) |
| Trocar de personagem | 200 ms | 168 ms |

- A grade dos 18 retratos entra logo depois do primeiro quadro e em partes
  (perfil de CPU: era o maior trabalho da tela). O lugar fica reservado.
- P2-04 resolvido: com a mesa 3D cheia em tela estreita, as etiquetas ficam
  menores, os nomes longos são cortados (o nome inteiro aparece ao passar o
  dedo ou o mouse) e as de trás sobem quando encostam em outra. Medido em
  360 px com 10 jogadores: as 10 aparecem, nenhuma por cima de outra.
- Botões pequenos (`size="sm"`) e abas ganharam área de toque de 44 px.
  Continua com 28 px o botão de anotação da mesa 2D, de propósito: uma área
  maior roubaria o toque do boneco ao lado.
- O CLS de `/jogar` subiu de 0,015 para 0,034: a fonte chega por volta de
  2,5 s na rede lenta e encurta o título. Pré-carregar a fonte custaria
  ~0,45 s de banda que o código também usa; ficou como está.

## Métricas de uso (aprovado e implementado em 09/12/2026; como ler: `docs/OPERATIONS.md`, seção 8)

Proposta: um contador próprio no servidor, sem serviço externo, sem cookie e
sem dado pessoal.

- **Quem conta.** Os eventos de partida saem do próprio servidor, que já sabe
  quando uma sala é criada, uma partida começa, termina ou é abandonada:
  `room_created`, `room_joined`, `match_started`, `match_completed`,
  `match_abandoned`. O navegador só envia o que o servidor não vê:
  `tutorial_completed`, `invite_sent`, `invite_accepted` (entrada por link de
  convite) e `session_started`.
- **O que é guardado.** Nome do evento, dia, contagem e, no máximo, o tipo de
  aparelho (celular, tablet ou computador). Nada de apelido, IP ou conversa.
  Para retenção D1/D7/D30, o identificador anônimo do perfil de convidado
  (que já existe), guardado como hash.
- **Mudança necessária.** Uma tabela nova (`DailyMetric`) e uma migração no
  banco de produção. Por isso precisa da sua aprovação antes.
- **Painel.** Uma rota protegida no servidor devolvendo os totais por dia.
  Pode virar uma página só sua depois.

O que mudou em relação ao plano: a retenção não guarda nenhum identificador,
nem com hash. Na primeira visita do dia, o servidor compara a data de criação
do perfil (que já existia) com hoje e só soma +1 em `returned_d1`, `_d7` ou
`_d30`. `user_registered` é a criação de perfil.

## Preparação comercial (plano, sem implementar)

- **Base que já existe.** `shared/src/cosmetics.ts` define molduras, adesivos e
  títulos com regra de desbloqueio. O servidor recusa um enfeite que o perfil
  não liberou (`sanitizeCosmetics` em `RoomManager`). É exatamente o ponto
  onde um item comprado entraria.
- **Estrutura proposta.** `CosmeticItem` (catálogo: tipo, raridade, preço de
  referência, ativo), `InventoryItem` (perfil, item, origem: progresso, evento
  ou compra, data) e `Purchase` (perfil, item, valor, gateway, id externo,
  estado, datas). A regra de liberar passa a aceitar "está no inventário".
- **Compras.** Só depois de uma especificação aprovada: confirmação pelo
  webhook do gateway, validado no servidor, nunca pelo navegador. Exige conta
  de verdade (o modelo `User` já existe), termos de uso com política de
  reembolso (Código de Defesa do Consumidor: arrependimento em 7 dias para
  compra on-line), recibo e canal de suporte. Nenhuma vantagem de jogo é
  vendida, só aparência.
- **LGPD.** A política de privacidade atual precisa de uma seção nova quando
  houver conta e compra (dados de pagamento ficam no gateway, nunca no KAIZZE).
