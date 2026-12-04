# Mesa 3D da partida — design

## Intenção

Trocar a mesa 2D da investigação por uma sala 3D no estilo "bar de mentirosos": os bonecos dos jogadores sentados em volta de uma mesa num escritório de detetive, com gestos e cabeças que olham para onde cada jogador aponta. O visual foi aprovado no protótipo descartável (artefato "Sala de investigação 3D", versão 4).

## Metas

- A mesa 3D mostra a partida real: 3 a 10 jogadores, quem pergunta, quem responde, quem posso escolher, minhas anotações (suspeito/confiável) e o andamento do turno.
- Os 18 avatares do jogo em 3D, no visual do protótipo.
- Gestos (Apontar, Joinha, Negativo, Acenar, Shh, De olho) com alvo, enviados pelo servidor.
- A cabeça de cada boneco segue o mouse/dedo do próprio jogador, visto por todos.
- Câmera "De cima" (padrão) e "Na cadeira", escolhida pelo jogador.

## Não-metas

- Dedo do meio (fica de fora; só reabrir com decisão do dono do projeto).
- Monetização ou cosméticos novos.
- Trocar o lobby, a votação ou a revelação: só a mesa da investigação muda.

## Antimetas (falha mesmo que funcione)

- Expor informação secreta: nada no 3D pode depender do papel (espião/local).
- Página inicial mais pesada: o 3D carrega só quando a mesa abre.
- Celular fraco travando: precisa existir a volta para a mesa 2D.
- Recriar personagens ou visual de jogo existente; arte com marca de terceiros.

## Restrições

- CSP atual (`script-src 'self'`): three.js entra empacotado pelo Vite, sem CDN.
- Deploy do front (Vercel) e do back (Render) acontecem em momentos diferentes: eventos novos não podem quebrar quem está com a página antiga.
- Cada push para `main` é deploy de produção e precisa de OK explícito.

## Abordagens consideradas

1. **three.js puro com wrapper React fino (escolhida).** O protótipo já é three.js puro; portar é direto, o bundle fica menor e o laço de render não passa pelo React.
2. react-three-fiber. Ergonomia React, mas reescreveria o protótipo inteiro e soma dependências.
3. Imagens pré-renderizadas dos bonecos. Leve, mas perde gestos, cabeça seguindo o mouse e câmeras.

## Entregas (cada uma com OK antes do push)

1. **Mesa 3D beta**: opção "Mesa 3D (beta)" acima da mesa, desligada por padrão, guardada no navegador; só aparece se o aparelho tem WebGL. Sala e cadeiras do protótipo, 7 bonecos prontos (Agente, ET verde, Boneco de neve de cartola, Cavaleira, Mago, Raposa, Robô) e um boneco provisório na cor do jogador para os outros 11. Etiquetas de nome, anotações e escolha de alvo como botões HTML sobre a cena (acessíveis por teclado). Reações em emoji atuais aparecem sobre a etiqueta. Câmeras e qualidade (Alta/Leve) num menu da mesa.
2. **Os avatares restantes** em 3D. Eram 12, não 11: o Agente é o sétimo boneco do protótipo, mas não é um avatar escolhível. Feito em `engine/bodies.ts`, sem boneco provisório.
3. **Gestos e olhar pelo servidor**: evento novo `game:gesture` (alvo validado na sala, limite de frequência) e `game:gaze` (só yaw/pitch, ~8/s, limitado no servidor). Os emojis continuam funcionando. Na mesa 2D o gesto aparece como figurinha.
4. **3D por padrão** com volta automática para 2D (sem WebGL, fps baixo, `prefers-reduced-motion`), troca manual nos Ajustes, testes ponta a ponta.

Nota (04/12/2026): fora da ordem acima, a escolha de personagem e a sala de
espera já ganharam os bonecos 3D, ligados por padrão (pedido do dono do projeto).
Veja `2026-12-04-palco-3d-design.md`. A mesa continua com "Mesa 3D (beta)"
desligada até a entrega 4.

## Decisões de construção (minhas)

- Código do motor em `frontend/src/components/game/table3d/engine/` (TypeScript sem React); componente `Table3D.tsx` com as mesmas props de `TableScene`, carregado com `React.lazy`.
- Mapeamento avatar → boneco numa tabela única testada (todo `AvatarId` tem entrada).
- Posição dos lugares numa função pura testada (eu sempre embaixo, ordem igual à mesa 2D).
- Etiquetas: a cena projeta a posição da cabeça; o React só posiciona.
