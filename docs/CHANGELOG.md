# Mudanças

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
