# Palco 3D: escolha de personagem e sala de espera — design

## Intenção

Levar os bonecos 3D da mesa para as duas telas que todo jogador vê antes da partida: a escolha de personagem e a sala de espera. O dono do projeto quer o 3D **ligado para todos** já nessas telas, sem esperar a etapa 4 (3D por padrão na mesa).

## Metas

- **Escolha de personagem** (`IdentityForm`, usado em Jogar, Perfil e na entrada por convite): o personagem escolhido aparece em 3D no palco da ficha policial, girando devagar; ao trocar, o novo entra com um pulinho. A grade de avatares continua 2D.
- **Sala de espera** (`WaitingRoom`): os bonecos 3D em pé na fila de suspeitos, na frente da régua de altura; quem acabou de entrar chega com um pulinho e os outros viram o rosto para ele.
- Ligado por padrão em todo aparelho capaz, com um botão "3D" nas duas telas para quem preferir 2D (guardado no navegador).
- O 2D atual continua sendo a reserva em todos os casos e o que aparece enquanto o 3D baixa.

## Não-metas

- Mudar a mesa da investigação ou a opção "Mesa 3D (beta)" (continua desligada por padrão até a etapa 4).
- Grade de avatares em 3D (18 cenas 3D numa tela é pesado demais e não ajuda a escolher).
- Gestos e olhar pelo servidor (etapa 3).
- Mudar a régua de altura ou o resto do layout da sala.

## Antimetas (falha mesmo que funcione)

- Atrasar a entrada: o 2D aparece na hora e o 3D só troca de lugar quando estiver pronto. Nunca uma tela vazia esperando o 3D.
- Celular esquentando ou travando numa sala de espera que pode durar minutos.
- Quebrar acessibilidade: nomes, coroa e o botão "Remover" continuam elementos HTML acessíveis por teclado e leitor de tela.
- Quebrar os testes ponta a ponta que procuram "Remover {apelido}" e os nomes na sala.

## Restrições

- CSP `script-src 'self'`: three.js vem empacotado, sem CDN.
- Um contexto WebGL por tela (a escolha e a sala nunca aparecem juntas; o Perfil tem só um formulário visível por vez).
- Até 10 jogadores na sala (`LIMITS.players.max`), telas de 360 px a 1920 px.

## Abordagens consideradas

1. **Palco leve só com os bonecos (escolhida).** Mundo novo e pequeno (luz, chão sombreado, bonecos), sem a sala do detetive. Reaproveita `kit.ts` e os corpos de `characters.ts`/`bodies.ts`; o three.js vira um pedaço compartilhado entre palco e mesa, então quem abre a mesa depois não baixa de novo.
2. Reaproveitar o mundo da mesa com outra câmera. Menos código novo, mas monta a sala inteira para mostrar um boneco: pesado justamente na tela de entrada.
3. Foto 3D de cada boneco mostrada como imagem. Leve para a placa de vídeo, mas perde giro, pulinho e olhar, e ainda baixa o three.js para tirar a foto.

## Decisões do dono do projeto

- 3D ligado para todos na escolha e na sala (não segue a opção da mesa).
- Abordagem 1 (palco leve).

## Decisões de construção (minhas)

- **Quando aparece o 3D** — função pura testada `stage3dEnabled({ webgl, pref, reducedMotion, saveData })`: só com WebGL, com a preferência ligada (padrão `true`, chave `kaizze.stage3d`), sem `prefers-reduced-motion` e sem `navigator.connection.saveData`.
- **Carregamento**: `React.lazy` com o 2D atual como `Suspense fallback` e um limite de erro que volta ao 2D e registra o erro (mesmo padrão de `Table3DSlot`). O 3D começa a baixar depois da primeira pintura da tela.
- **Motor**: `table3d/engine/stage.ts` (TypeScript sem React) com `createStage(canvas, mode)`, `setFigures(lista)`, `onFrame(tags)`, `setActive`, `resize`, `dispose`. Fundo transparente (a régua de altura e o fundo atuais continuam atrás do canvas).
- **Escolha**: canvas quadrado do tamanho do palco atual (~120 px), câmera de busto (cabeça e ombros, como o retrato), giro lento de ±25°, pulinho ao trocar. Só um boneco montado por vez; o anterior é descartado.
- **Sala**: posições numa função pura testada `lineupPositions(n, cols)`: uma fileira até caber; em tela estreita (menos de ~520 px) duas fileiras, a de trás um pouco mais alta. Vagas abertas como uma marca no chão com o texto "Vaga aberta" em HTML (até 4, como hoje).
- **Etiquetas**: nome, título, coroa e "Remover" continuam elementos HTML posicionados pela projeção da cabeça de cada boneco (o mesmo esquema das etiquetas da mesa).
- **Desconectado**: o boneco cochila (cabeça baixa, olhos fechados) e a etiqueta mostra "Reconectando…", como hoje.
- **Desempenho**: no máximo 30 quadros por segundo; para de desenhar com a aba escondida ou o palco fora da tela; densidade de pixels até 1,5 em toque; sombra simples no chão (sem mapa de sombras).
- **Botão "3D"**: pequeno, no canto do palco, com `aria-pressed`, nas duas telas; some quando o aparelho não tem WebGL.

## Testes

- Unidade: `stage3dEnabled`, `lineupPositions` (sem sobreposição, centrado, 1–10 bonecos, uma e duas fileiras), preferência `stage3d` começa ligada.
- Componente: sem WebGL (ambiente de teste) a escolha e a sala renderizam o 2D atual; o botão "3D" não aparece.
- Ponta a ponta: os três roteiros atuais continuam passando (o Chromium do CI tem WebGL por software, então eles passam a exercitar o 3D). Uma varredura local com a escolha e a sala em 3D em celular, tablet e desktop, sem erros no console nem rolagem horizontal.
- Medir o tamanho do pedaço novo e conferir que a página inicial (`/`) não baixa three.js.

## O que fica para quem constrói

Luzes e enquadramento exatos, tempo e curva do pulinho, cor da marca de vaga.
