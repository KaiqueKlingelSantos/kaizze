# Redesign "Modern Social Mystery": especificação de design

Data: 2026-12-03 · Status: aprovado pelo dono do projeto (painel de direção de arte, versão 2)

Painel de referência: https://claude.ai/artifact/LBeQFS9bRgeoqngu9bExa9 (privado)

## Intenção

Dar ao KAIZZE uma identidade própria e adulta, sem perder a vida e a cor de jogo `.io`
que os jogadores já reconhecem. A versão 1 da direção (petróleo, papel e luminária)
foi considerada fria e vazia; a versão 2 mantém a sala de interrogatório como camada
de interface e devolve a cidade viva ao fundo, com a nave cruzando o céu.

Conceito: **uma cidade que não dorme, vista da sala de interrogatório.** Lá fora, céu
azul-noite com luz quente no horizonte, janelas acesas, letreiros, holofotes e o disco
voador. Aqui dentro, documentos de papel e a **tarja**, assinatura da marca, que esconde
o que só alguns sabem.

## Objetivos

- Identidade visual reconhecível e original (nada de kit SaaS, vidro, gradiente decorativo).
- Cada cor com uma função declarada.
- Cenário vivo de volta (cidade, lua, holofotes, nave), redesenhado no traço novo.
- Os 20 personagens redesenhados como "retrato de suspeito" (luz única do alto à
  esquerda, plano de sombra recortado, três tons por personagem, silhueta preservada).
- Cor por jogador, como em jogos `.io`, usada como identificação.
- Experiência de celular própria, não desktop comprimido.
- Movimento que responde ao jogo; respeito total a `prefers-reduced-motion` e ao modo leve.

## Não objetivos

- Mudar regras, protocolo de socket, lógica do servidor, cosméticos ou desbloqueios.
- Mudar os valores de `REACTIONS` no `shared` (o front só troca a forma de desenhar).
- Reescrever páginas inteiras sem necessidade; o redesign usa os tokens existentes.

## Anti-objetivos (falha mesmo que funcione)

- Expor informação secreta (papel, local, espião) em qualquer estado visual novo.
- Animação que atrase uma ação de jogo ou rode em loop pesado no celular.
- Contraste de texto abaixo de 4,5:1.
- Ficar "frio e vazio" de novo: fundo liso sem cena.

## Restrições

- React + Vite + Tailwind v4 (`@theme`), Lucide, motion, Zustand. Sem dependência nova
  além da fonte (Archivo, auto-hospedada via `@fontsource-variable`, porque a CSP só
  permite `font-src 'self'`). Geist, Geist Mono, Rubik e Instrument Serif saem se não
  forem mais usadas.
- Testes existentes (unidade, E2E, axe) continuam passando; `npm run check` verde.

## Sistema visual

### Cores (função de cada uma)

| Token | Valor | Função |
|---|---|---|
| Noite 950/900/850/800/700/600 | `#0C1433` `#111A3D` `#141E45` `#1A2550` `#1E2A5C` `#2A3870` | céu, fundo e superfícies em alturas |
| Papel | `#ECE4D3` (sombra `#D6CCB8`) | texto principal e documentos (carta, código, placas, avisos) |
| Tinta | `#13262B` | texto sobre papel |
| Amarelo KAIZZE | `#FFC547` (degrau `#D99A1E`) | marca e **um** botão principal por tela; texto escuro por cima |
| Ultravioleta | `#A396FF` / fill `#6A58EE` | segredo: espião, tarja, palpite |
| Lacre | `#E5484D` / fill `#C2343A` | acusação, voto, tempo acabando, erro |
| Verificado | `#4CC38A` | conectado, pronto, confirmado (sempre pequeno) |
| Cor do jogador | coral `#FF6B5B`, âmbar `#FFB547`, menta `#3DDC97`, céu `#4CC9F0`, azul `#5B8CFF`, lavanda `#A78BFA`, rosa `#FF7AC6`, lima `#A8E063` | identifica cada pessoa (placa, nome, chat, voto, histórico) |
| Luz da cidade | janelas `#FFD27A`, horizonte coral/magenta | só no cenário, nunca em controle |

Cor do jogador: derivada no front pela ordem de entrada dos jogadores na sala (índice
estável na lista recebida do servidor), sem mudar o protocolo.

### Tipografia

Família única: **Archivo** (eixos `wdth` 62–125 e `wght`).

- Display: `wdth` ~70, peso 800, para títulos de tela e seção.
- Texto: `wdth` 100, pesos 400–650.
- Código da sala e etiquetas de evidência: `wdth` 125, peso 700, espaçamento 0,08em,
  algarismos tabulares (substitui o uso de fonte mono).
- Escala: 72–96 / 40–48 / 22 / 17 / 15–16 / 13 (mínimo).

### Forma

- Documentos (papel): canto 3px, sombra de "objeto sobre a mesa".
- Controles: canto 8px. Superfícies: 6px. Pílula só para status.
- Botões mantêm o "degrau" de jogo (sombra inferior que afunda ao clicar).

### Marca

- Logotipo: mesmas letras; diagonais dos Z em amarelo (lidas como tarjas).
- Símbolo e ícone do app: o **K** do logotipo em papel, com o braço superior em amarelo
  (a tarja), sobre azul-noite. Alternativa aprovável: **Kz** (z pequeno com diagonal
  amarela). Substitui o mascote no quadrado azul. Favicon e ícones PWA regenerados.

### Personagens

Os 20 bustos de `characters.tsx` são redesenhados mantendo `AvatarId`, nomes, grupos e
silhueta. Regras: luz do alto à esquerda, plano de sombra recortado em cada forma,
três tons por personagem (cor, sombra da cor, tinta), olhos sem brilho infantil, sem
bochecha rosada. Moldura de "ficha policial" (régua de altura e placa com faixa na cor
do jogador) onde o retrato aparece grande.

### Cenários

- Cidade (início, perfil, sala de espera): céu azul-noite com luz quente no horizonte,
  estrelas, lua chapada com plano de sombra, três camadas de prédios mais baixas,
  janelas quentes, letreiros em contorno, antenas piscando, holofotes, disco voador.
- Partida: sala de interrogatório com janela para a cidade (a nave passa pela janela),
  luminária sobre quem está na vez.
- Resultado: cidade ao amanhecer.
- Na partida o cenário fica mais escuro e calmo. Modo leve e redução de movimento param
  tudo no estado final.

## Movimento

- Ambiente: estrelas, janelas, antenas, holofotes e a nave (~40 s por travessia).
- Respostas ao jogo: a tarja se retira (revelar papel/local/resultado, ~550 ms,
  `clip-path`/`scaleX`), a luz troca de pessoa na vez, o voto trava no suspeito (~350 ms).
- Botões: `scale(.97)` / degrau ao pressionar; transições de 150–250 ms com ease-out.
- Nada bloqueia input; nenhuma animação de entrada atrasa uma ação.

## Telas

- Início: título grande, carta de local interativa (investigador/espião) sobre a cidade,
  CTAs "Criar sala" (amarelo) e "Entrar com código"; passos da rodada numerados.
- Criar/entrar (Jogar): formulário curto com identidade (apelido + personagem).
- Sala de espera: código como etiqueta de papel, fila de suspeitos com régua de altura e
  cor por jogador, regras resumidas, ação principal do anfitrião.
- Partida: luz na vez, carta do jogador em papel (tarja para o espião), locais como lista
  para riscar, cronômetro como linha fina que fica lacre nos últimos 30 s. No celular,
  carta e ações ao alcance do polegar; locais/chat/histórico em abas.
- Votação, última chance, revelação e resultado seguem os mesmos componentes.

## Reações

Os seis valores de `REACTIONS` continuam no protocolo; o front desenha cada um com um
ícone próprio no estilo da marca, com `aria-label` do sentimento.

## O que fica para o construtor

Distribuição exata dos componentes em cada tela secundária (perfil, termos, 404),
detalhes de espaçamento e a ordem de redesenho dos personagens, desde que as regras
acima sejam seguidas. O resultado é documentado em `DESIGN.md` na raiz.

## Abordagens consideradas

1. **Retematizar pelos tokens + ajustar componentes-chave (escolhida).** Remapeia o
   `@theme`, troca fonte, ajusta primitivas e as telas principais. Menor risco para o
   multiplayer e menos código duplicado.
2. Reescrever as telas do zero com novos componentes: mais liberdade, mas viola
   "não reescreva o projeto" e arrisca regressões de estado.
3. Só trocar paleta e fonte: rápido, mas não entrega identidade nem os personagens.
