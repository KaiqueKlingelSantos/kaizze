# Mudanças

## 30/12/2026 — Missões diárias e semanais

- Duas missões do dia e uma da semana, iguais para todo mundo, no perfil, com
  barra de progresso e quanto tempo falta para trocar. Recompensa:
  experiência para o nível (+30 e +100).
- Objetivos: terminar partidas, votar no espião certo, perguntar a quem ainda
  não tinha sido perguntado e vencer (nenhuma missão pede só vitórias).
- Banco: tabela nova `ProfileMission` (migração
  `20261230130000_profile_missions`), ligada ao perfil; apagar o perfil apaga
  as missões. Não mexe em tabela existente.
- Nova rota `GET /api/profiles/me/missions` (com a chave do perfil).

## 30/12/2026 — Conquistas

- Sete conquistas com barra de progresso no perfil: votar no espião certo,
  acertar o local na última chance, vencer em sequência e jogar 100 partidas.
- Banco: 4 colunas novas no perfil (`correctVotes`, `lastChanceGuesses`,
  `winStreak`, `bestWinStreak`), todas começando em zero. A migração
  `20261230120000_profile_achievements` só acrescenta colunas; o comando para
  desfazer está no próprio arquivo. Partidas anteriores não guardavam esses
  dados, então as conquistas contam a partir de agora.
- A sequência é atualizada numa instrução só no banco (sem ler antes), para não
  se perder com duas partidas terminando ao mesmo tempo.

## 30/12/2026 — Nível e experiência; partida curta não conta no perfil

- Perfil com nível e barra de experiência: 10 por partida, +15 por vitória,
  +10 a mais por vitória como espião. Calculado das estatísticas que já
  existem (sem mudança no banco). O resultado mostra "+25 de experiência"; para
  convidados, quanto a partida daria com um perfil.
- Uma partida só entra no perfil (estatísticas, enfeites, nível e histórico) se
  a investigação durou 1 minuto ou teve 3 perguntas. Mais curta, vale só no
  placar da sala, e o resultado avisa. Fecha a brecha de "fabricar" vitórias com
  várias abas (G-02).
- O teste ponta a ponta faz 3 perguntas e confere o aviso de experiência.

## 29/12/2026 — Painel do administrador

- Página `/admin`: com a chave das métricas, mostra perfis ativos e novos,
  salas, partidas iniciadas, concluídas e abandonadas (com as taxas), convites,
  erros do navegador, retenção D1/D7/D30, partidas concluídas por dia (com a
  tabela dia a dia), aparelhos, enfeites mais usados e o estado do servidor
  agora. Sem a chave certa o servidor não entrega nada. Fora dos buscadores.
- Novos contadores, só números por dia: perfis ativos (primeira visita do dia),
  erros relatados pelos navegadores e uso de cada enfeite. A política de
  privacidade diz isso.
- O ponto verde de "Conectado" ganhou `role="img"` (o leitor de tela ignorava o
  rótulo).
- `/admin` respondia com status 404 na Vercel (a página abria, mas como "não
  encontrada"). Entrou na lista de rotas, e um teste novo compara as rotas do
  site com a configuração da Vercel para isso não se repetir.

## 29/12/2026 — Votação antecipada pede maioria

- Na votação antecipada, uma acusação só vale com mais da metade dos votos de
  quem está votando. Antes, um voto sozinho (às vezes o do próprio espião)
  encerrava a partida quando o tempo da votação acabava. Sem maioria, a
  investigação continua com o tempo que restava. A votação final não mudou:
  continua valendo o mais votado.
- A tela da votação antecipada, a confirmação de convocar e as regras da
  página inicial agora dizem que acusar um inocente dá a vitória ao espião.
- Teste de carga local (`scripts/load-local.mjs`) e auditoria de 29/12 em
  `docs/EVOLUCAO.md`.

## 09/12/2026 — Nomes legíveis na sala de espera 3D cheia

- No celular, com 8 a 10 jogadores na fila 3D, o nome quebra em até duas
  linhas com letra um pouco menor, em vez de virar "Ag…". Ao passar o mouse,
  aparece o nome inteiro.
- A coroa e o botão de remover ficam sempre por cima dos nomes: em telas de
  320 px, o nome de quem está atrás cobria o "Remover" de quem está na frente.
- Página do itch.io: a mesa (computador e celular) e a sala de espera agora
  aparecem em 3D.

## 09/12/2026 — Material de lançamento e pacote do itch.io

- `docs/lancamento/`: roteiro do teste com amigos (com ficha para devolver),
  textos e passo a passo da página do itch.io, três roteiros de vídeo curto e
  os cuidados antes de postar. Capa do itch.io e 7 capturas de uma partida real.
- Pacote do itch.io (`npm run build:itch`): uma página leve que abre o jogo
  oficial numa aba nova. O site continua proibindo ser aberto dentro de outra
  página (proteção contra clickjacking); nada muda no site publicado.
- `scripts/og-image.mjs` aceita outro tamanho, zoom e arquivo de saída (usado
  para a capa do itch.io). Sem mudança na imagem de prévia dos links.
- Aviso: a tarefa que mantinha o servidor acordado roda só de 2 a 4 vezes por
  dia no GitHub, não a cada 10 minutos. Saídas em `docs/lancamento/README.md`.

## 09/12/2026 — Métricas de uso (sem dado pessoal)

- O servidor passa a contar por dia: perfis criados, salas criadas, entradas,
  partidas iniciadas, terminadas e abandonadas, e perfis que voltaram 1, 7 ou
  30 dias depois. O site conta sessões, tutorial concluído, convites enviados
  (copiar link ou código) e aceitos (entrar pelo link), com o tipo de aparelho.
- Só números por dia: sem apelido, IP, cookie ou identificador. Quem usa "não
  rastrear" no navegador não envia nada. Política de privacidade atualizada.
- Tabela nova `DailyMetric` (migração aplicada sozinha no próximo deploy do
  Render). A leitura (`GET /api/metrics`) só existe com `METRICS_TOKEN`
  configurado no Render; veja `docs/OPERATIONS.md`, seção 8.

## 08/12/2026 — Tela de entrar mais leve e mesa 3D cheia legível

- A tela de entrar e o perfil travam menos ao abrir no celular: os retratos
  dos personagens entram logo depois do primeiro quadro, em partes.
- Mesa 3D com 8 a 10 jogadores no celular: etiquetas menores, nomes longos
  cortados e nenhuma etiqueta por cima de outra. Antes, duas sumiam atrás das
  outras.
- Botões pequenos e abas aceitam o toque numa área de 44 px.

## 08/12/2026 — Auditoria de produto: mais rápido e melhor no celular

- Trocar de personagem ficou duas vezes mais rápido no celular: só o retrato
  antigo e o novo se redesenham. As telas da sala e de entrar só se redesenham
  quando muda o que elas mostram, e não a cada mensagem do chat.
- A tela de entrar carrega mais rápido: o apelido e o código da sala são
  conferidos com funções pequenas (o servidor continua validando tudo) e a
  tela é baixada em segundo plano enquanto a inicial está aberta. Isso não
  acontece com economia de dados ligada nem na rede 2G.
- O cronômetro atualiza uma vez por segundo, e o holofote da mesa 2D não anima
  mais o filtro de cor dos outros jogadores.
- Mesa 2D no celular: com até 6 jogadores a mesa fica quadrada, e com 7 a 10
  fica mais alta que larga. Os bonecos não se sobrepõem mais e os nomes ficam
  dentro da tela, mesmo em 320 px.
- Botões pequenos (som, remover jogador, botão 3D) agora aceitam o toque numa
  área de 44 px, sem mudar o desenho. O botão de anotação na mesa 2D cresceu.
- No celular o palco 3D começa desligado para poupar bateria. O botão "3D"
  continua ligando.
- Diagnóstico completo e planos de métricas e comercial em
  `docs/AUDITORIA_PRODUTO.md`.

## 05/12/2026 — Mesa 3D: a pergunta fica clara e a cena roda mais leve

- Quando alguém escolhe quem responde, quem pergunta vira o corpo e aponta para
  a pessoa; quem foi chamado dá um pulinho e se vira de volta. Um arco na cor de
  quem pergunta sai dele e termina numa seta na frente de quem responde, sempre
  por cima dos bonecos. Depois de uns segundos o arco fica mais fraco, mas
  continua lá até a resposta.
- No meio da cena aparece por quase 3 segundos "Fulano pergunta para Ciclano",
  com os nomes nas cores de cada um. Para quem foi chamado: "pergunta para
  você!" e o lembrete de não entregar o local.
- Mais leve: no máximo 60 quadros por segundo (telas de 120 Hz fazem metade do
  trabalho) e a sombra da luminária é refeita a cada 3 quadros. Se o aparelho
  ficar abaixo de ~40 quadros por segundo por 2 segundos, a mesa baixa sozinha a
  resolução e depois a sombra, um degrau por vez, sem voltar a subir.
- O botão "3D" agora sempre aparece, na escolha, na sala e na partida. Sem 3D no
  navegador, ele fica riscado e, ao tocar, explica como ligar a aceleração de
  hardware no Chrome. Com o 3D desligado por causa do aparelho (sem placa de
  vídeo, "reduzir movimento" ou economia de dados), dá para ligar no botão.
- Bonecos corrigidos: o cajado do Arcano atravessava o braço (agora fica em pé)
  e a faixa dourada do manto flutuava na frente dele; a estrela da Morgana
  flutuava longe do chapéu (agora fica presa na ponta); a Lyra tinha uma placa
  de cabelo clara nas costas (agora é o capuz descendo como capa).

## 04/12/2026 — Personagens em 3D na escolha e na sala de espera

- Na escolha de personagem, o escolhido aparece em 3D na ficha policial,
  girando devagar; ao trocar, o novo entra com um pulinho.
- Na sala de espera, os agentes ficam em pé em 3D na fila de suspeitos. Quem
  chega dá um pulinho e os outros viram o rosto para ele; quem cai cochila até
  voltar. Nome, título, coroa e o botão de remover continuam em texto, sobre
  cada boneco. No celular, com muita gente, a fila vira duas fileiras (a de trás
  num degrau).
- Vem ligado em aparelhos com placa de vídeo. Um botão "3D" no canto do palco
  volta para o 2D (fica guardado no navegador). Sem placa de vídeo, com
  "reduzir movimento" ou com economia de dados, fica no 2D de sempre.
- O 2D aparece na hora e o 3D só entra quando está pronto. Se o 3D falhar, a
  tela volta sozinha para o 2D.
- A página inicial continua sem baixar o 3D. O pedaço do three.js agora é
  dividido entre a sala e a mesa: quem abre a Mesa 3D depois não baixa de novo.
- Corrigido: rolagem para o lado na sala de espera em telas de 360 px.

## 04/12/2026 — Mesa 3D: elenco completo

- Os 12 avatares que ainda apareciam como boneco provisório ganharam boneco 3D
  próprio, nas cores e traços do retrato 2D: Olhudo, Tentáculo, Cosmonauta,
  Trino, Nevasca, Gravetinho, Sombra, Grom, Lyra, Capitã Vela, Morgana Lua e
  Kenji. Agora todos os 18 avatares têm boneco 3D.
- Corrigido: as pupilas ficavam escondidas dentro do branco do olho (Mago,
  Raposa e os bonecos novos).

## 04/12/2026 — Auditoria de qualidade

### Corrigido

- Quem perde a conexão enquanto entra numa sala não vira mais um jogador
  "online" fantasma ocupando vaga e apelido (KZ-002).
- Pedidos repetidos de criar ou entrar em sala pela mesma conexão não deixam
  mais salas órfãs (KZ-001).
- Se o servidor reinicia no meio da votação ou da revelação, a sala espera 20 s
  o grupo voltar, em vez de o primeiro a reconectar decidir sozinho (KZ-003).
- A conexão de reserva sem WebSocket voltou a funcionar: quem está numa rede que
  bloqueia WebSocket consegue jogar (KZ-009).
- Sala encerrada após 12 horas avisa quem ainda está nela (KZ-005).
- O servidor registra o motivo quando o banco de dados cai (KZ-006).

### Segurança

- A conexão em tempo real só aceita o site do jogo (`CORS_ORIGINS`) (KZ-004).
- O CI falha se uma dependência de produção tiver vulnerabilidade alta ou crítica (KZ-008).

### Documentação e testes

- Novos: `QA_REPORT.md`, `BUGS.md`, `SECURITY_AUDIT.md`, `TESTING.md`.
- `DEPLOY.md`: `TRUST_PROXY=3` e salas que sobrevivem a reinícios (KZ-007).
- 16 testes automáticos novos; o e2e de League of Legends entrou no CI (KZ-008).

## 04/12/2026 — Mesa 3D (beta)

- Opção "Mesa 3D" na investigação, desligada por padrão: sala do detetive, sete
  personagens em 3D, etiquetas para escolher quem responde, câmera de cima ou na
  cadeira, qualidade alta ou leve. Sem suporte a 3D, a opção não aparece.
