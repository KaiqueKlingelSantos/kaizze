# KAIZZE — Design

Guia do sistema visual do KAIZZE. Antes de criar ou mudar uma tela, leia este documento. Os tokens ficam em `frontend/src/styles/index.css` (`@theme`). Quando o código e este texto discordarem, vale o código, e este texto deve ser corrigido.

## Identidade

Um de vocês não sabe onde está. O KAIZZE é dedução social na mesa: todos sabem o local, menos o infiltrado, e a conversa decide quem é quem. A interface precisa parecer **o próprio caso**, não um painel de SaaS com um jogo dentro.

Três coisas sustentam a marca:

1. **A cidade de noite.** Um azul-noite quente, janelas acesas e um disco voador cruzando o céu. É o fundo de tudo e nunca disputa atenção com o conteúdo.
2. **O documento.** Carta de papel, ficha, placa e carimbo. O que é informação do jogo aparece em papel claro sobre a noite.
3. **A tarja.** A barra preta que cobre o local. É a assinatura do KAIZZE: o espião vê a tarja; o investigador vê a tarja se levantar.

## Direção: "Modern Social Mystery"

- A **partida** é uma mesa de interrogatório: mesa de madeira, luz de luminária que segue quem pergunta e uma pasta no centro com a vez e o relógio.
- A **sala de espera** é uma fila de reconhecimento, com régua de altura (1,2–1,8 m) atrás dos jogadores.
- A **votação** é a identificação do suspeito: parede com régua, placas "Suspeito N" e um lacre de cera quando o voto é registrado.
- O **resultado** é o caso encerrado: carimbo CAPTURADO / ESCAPOU, o local revelado sob a tarja e o placar.
- O tom é de mistério leve, nunca de terror. Personagens arredondados, humor na reação e frases curtas.

O que evitamos de propósito: rótulos em caixa alta acima de cada título, índices "01 / 02" em coisas que não são sequência, textos com pontos médios entre itens, brilho neon, desfoque de vidro, cartões idênticos com a mesma sombra cinza e um degradê como decoração.

## Paleta e função de cada cor

Cada cor tem **um** trabalho. Quando uma cor aparece fora da sua função, a tela perde significado.

| Token | Hex | Função |
|---|---|---|
| `ink-950` | `#0c1433` | Noite: fundo do app, `theme-color`, manifest |
| `ink-900 … ink-600` | `#111a3d` → `#2a3870` | Superfícies em alturas (painel, campo, borda forte) |
| `fg` / `paper` | `#ece4d3` | Texto principal e documentos (o papel é o próprio texto) |
| `fg-muted` | `#b3bad9` | Texto de apoio |
| `fg-subtle` | `#959ec6` | Legendas e metadados |
| `paper-dim` | `#d6ccb8` | Verso de carta, envelope |
| `ink-text` | `#13262b` | Texto sobre papel; cor da tarja |
| `brand` | `#ffc547` | **Marca e a ação principal.** Um botão amarelo por tela |
| `violet` / `violet-fill` | `#a396ff` / `#6a58ee` | **Segredo:** o que é do espião (papel, palpite, jogada secreta) |
| `danger` / `danger-fill` | `#ff7a7d` / `#c2343a` | **Lacre:** acusar, votar, expulsar, erro, relógio nos últimos 30 s (vez de perguntar: 10 s) |
| `ok` | `#4cc38a` | Confirmado, conectado, vitória dos investigadores |
| `warn` | `#ffb547` | Atenção (relógio no último minuto) |
| Cor do jogador | `usePlayerColor(id)` | Identidade: faixa da placa, nome no chat e no histórico, linha de pergunta. Calculada só da lista atual (cor preferida pelo id, colisão resolvida por ordem de entrada), então todos os clientes veem a mesma cor |

Regras:

- **Amarelo só para marca e CTA principal.** Destaque, foco e seleção usam papel (`paper`), não amarelo. O anel de foco é `2px solid var(--color-paper)`.
- **Violeta nunca aparece para o investigador** como pista de quem é o espião. Ela marca o que o próprio espião vê ou faz.
- **Vermelho só para ações que não se desfazem** ou para perigo real.
- A cor do jogador nunca é o único sinal: sempre vem com o nome.

### Contraste (WCAG 2.1, sobre `ink-950` salvo indicação)

| Par | Razão |
|---|---|
| `fg` | 14,3 : 1 |
| `fg-muted` | 9,4 : 1 |
| `fg-subtle` | 6,9 : 1 (5,6 sobre `ink-800`) |
| `on-brand` sobre `brand` | 11,6 : 1 |
| `ink-text` sobre `paper` | 12,4 : 1 |
| branco sobre `violet-fill` | 4,9 : 1 |
| branco sobre `danger-fill` | 5,5 : 1 |
| `violet` / `danger` / `ok` | 7,2 / 7,2 / 8,1 : 1 |

Todos os pares de texto passam AA; os de texto normal passam AAA, exceto os botões violeta e vermelho, que passam AA.

## Tipografia

Uma família, **Archivo** (variável, com eixo de largura), hospedada no próprio app, porque a CSP só permite `font-src 'self'`. A personalidade vem da largura, não de uma segunda fonte.

| Uso | Classe | Configuração |
|---|---|---|
| Títulos (`h1`–`h3`) | `.font-display` / automático | peso 800, largura 72 %, `letter-spacing -0.005em` |
| Texto corrido | padrão | peso 400–500, largura 100 % |
| Botões | automático | peso 600, largura 92 % |
| Código da sala, relógio, placar | `.font-code` | largura 125 %, algarismos tabulares |

Escala usada: 12,5 · 14 · 15 · 16 · 18 · 22 · 28 · 36 · 48 · 64 px. Texto corrido e controles ficam em 12,5 px ou mais; legendas curtas de placas, selos e contadores usam 12 px (e três casos de 11–11,5 px em placas pequenas). Linhas de texto corrido têm até cerca de 70 caracteres (`max-w-[60ch]`). Títulos usam caixa de frase e uma cor só, sem palavra destacada.

## Sistema

- **Raios:** `--radius-doc 3px` (papel), `--radius-card 6px` (painéis), `--radius-control 8px` (botões e campos). A hierarquia está no raio: papel é quase reto e controles são macios.
- **Linhas:** `--line` (papel a 9 %) e `--line-strong` (16 %). Bordas são finas e quentes, nunca cinza puro.
- **Sombras:** só onde existe objeto físico (carta, pasta, botão com degrau). Painéis não têm sombra.
- **Superfícies:** `.doc` é a superfície de papel (fundo `paper`, texto `ink-text`, raio de documento). Painéis usam `ink-900`/`ink-850` com `--line`.
- **Alvos de toque:** no mínimo 44 × 44 px em tudo que é clicável na partida (reações, chat, enviar, menu). `touch-action: manipulation` em botões e links.
- **Espaço:** grade de 4 px; gutter lateral de 16 px no celular e 24–32 px no desktop.

## Componentes

| Componente | Arquivo | Notas |
|---|---|---|
| `Button` | `components/ui/Button.tsx` | `primary` (amarelo, degrau), `secondary` (contorno de papel), `ghost`, `signal` (violeta, espião), `danger` (lacre). `sm` 36 px, `md` 44 px, `lg` 48 px |
| `LogoMark` / `Logo` | `components/brand/Logo.tsx` | O "K" com tarja; também é o selo do envelope |
| `CaseCard` / `TarjaText` | `components/game/CaseCard.tsx` | Documento girado −1,4°, com carimbo CONFIDENCIAL / SEM ACESSO. `TarjaText` é a tarja que se levanta (550 ms, `cubic-bezier(.65,0,.35,1)`) |
| `RoleCardFace` / `RoleCardBack` / `RolePeek` | `components/game/RoleCard.tsx` | Carta de papel com foto do local. O espião vê a tarja fixa sobre "Local desconhecido"; o investigador vê a tarja subir após 380 ms. `data-testid="location-name"` |
| `TableScene` / `Character` | `components/game/` | Mesa, luz que segue quem pergunta, pasta central com o relógio. Placa de papel com faixa na cor do jogador |
| `Timer` / `CountdownBar` | `components/game/Timer.tsx` | Só linha e número (`font-code`). Papel, depois `warn` no último minuto e `danger` nos últimos 30 s; o relógio da vez (pasta da mesa) e a `CountdownBar` ficam vermelhos nos últimos 10 s. `role="timer"` |
| `ReactionGlyph` / `ReactionBar` | `components/game/` | Ícones da marca dentro de um selo na cor do jogador, sem emoji |
| `WaxSeal` | `VotingScreen` | Lacre de cera com martelo; marca "Voto registrado" |
| `LocationsPanel` | `components/game/` | Lista em texto, duas colunas; riscar usa `line-through decoration-danger`; o palpite do espião usa a mira violeta |
| `Confetti` | `components/game/` | Tiras de papel; some com movimento reduzido |
| Cartão de compartilhar | `lib/shareCard.ts` | Canvas com a mesma paleta, Archivo condensada e carimbo |

## Animação

O movimento existe para **mostrar o que mudou** ou **dar vida ao cenário**, nunca para enfeitar a entrada de cada bloco.

- **Momentos assinados:** a tarja se levantando (revelação e resultado), o carimbo caindo (`kz-stamp`), o lacre de cera (escala 1,35 → 1 em 350 ms) e a luz da luminária indo até quem pergunta (600 ms).
- **Cenário vivo** (`kz-*` em `index.css`): janelas piscando, estrelas, chuva, poeira, disco voador. Todos são lentos (4–42 s) e ficam atrás do conteúdo.
- **Respostas a toque:** botões afundam 2 px (`active:translate-y-[2px]`) ou encolhem para 0,97 em 150 ms, com `cubic-bezier(0.23,1,0.32,1)`. Transições declaram as propriedades (`transition-[width,background-color]`), nunca `transition-all`.
- **Movimento reduzido:**
  - `MotionConfig reducedMotion="user"` cobre o motion/react;
  - a regra global `prefers-reduced-motion` reduz animações CSS a 0,01 ms e 1 iteração;
  - `.kz-lite` desliga o cenário em aparelhos fracos;
  - o confete fica oculto;
  - a tarja usa `motion-reduce:transition-none`.

  Medido em `/`, `/jogar` e `/perfil`: 0 animações infinitas rodando com `reducedMotion: 'reduce'`.

## Regras responsivas

- **Celular primeiro, testado em 320 px.** Nenhuma tela pode criar rolagem lateral; `html { overflow-x: clip }` é a rede de segurança, não a solução.
- **Início no celular:** título, carta do caso, botões, texto e chips, nessa ordem. No desktop, título e carta lado a lado.
- **Partida no celular:** a mesa ocupa a largura toda, a pasta central tem `w-[78%]` e o painel de locais/chat/histórico vira abas abaixo. No desktop, a mesa fica à esquerda e o painel lateral (relógio, papel, locais) à direita.
- **Sala de espera:** os rótulos da régua de altura só aparecem a partir de `sm`; no celular os personagens quebram em linhas, mantendo a fila.
- **Carimbos e selos** usam posição diferente no celular (`left-[30%]`/`left-[34%]`) para não sair da tela.
- Alturas usam `100dvh`, não `100vh`.

## Padrão para telas novas

1. **Escolha a metáfora.** Que objeto do caso esta tela é: ficha, placa, carta, pasta, mural? Se não for nenhum, use um painel `ink-900` simples.
2. **Um amarelo.** Decida qual é a ação principal. Ela é `Button variant="primary"`; o resto é `secondary` ou `ghost`.
3. **Informação do jogo vai no papel** (`.doc`, `text-ink-text`). Controles ficam na noite.
4. **Segredos:** se algo só uma pessoa pode ver, renderize no cliente dela e nunca coloque o valor em atributo, `title` ou texto oculto. Cubra com `TarjaText` quando fizer sentido. Teste como em `__tests__/secrecy.test.tsx`.
5. **Título** com `h1`/`h2` (já vem condensado), em caixa de frase, sem rótulo acima.
6. **Verifique** em 320, 375, 768, 1280 e 1440 px; com movimento reduzido; teclado (foco visível); `npm run check` e `npm run test:e2e` (axe sem violações graves ou críticas).
7. **Textos:** verbo no botão ("Criar sala", "Confirmar voto"), o mesmo nome do começo ao fim do fluxo, reticências "…" em placeholders e carregamento, erro que diz o que fazer.

## Notas (0–10) com evidência

Avaliação do redesign no branch `redesign`, em 03/12/2026.

| Critério | Nota | Evidência |
|---|---|---|
| Identidade própria | 9 | Cidade de noite, documento e tarja aparecem do início ao cartão de compartilhar. O logo "K" com tarja vira selo do envelope. Nenhum componente parece de kit pronto. |
| Coerência do sistema | 8,5 | Uma família, três raios por hierarquia e cores com função única. Uma varredura trocou `white/` por `paper/`, `font-mono` por `font-code` e removeu `backdrop-blur` de todas as telas secundárias. Ainda há alguns hex soltos em estados de hover dos botões. |
| Hierarquia e clareza | 8,5 | Um CTA amarelo por tela (o "Jogar" do cabeçalho virou secundário no perfil). Pasta central da mesa diz de quem é a vez. Relógio muda de cor em 1 min e 30 s; o da vez, em 10 s. |
| Mobile | 8,5 | Varredura de 320 a 1440 px em `/` e `/jogar` e capturas da partida em 320/375/1280 sem rolagem lateral. Alvos de 44 px na partida. A régua da sala de espera some no celular, o que é uma perda aceita. |
| Acessibilidade | 8,5 | Os dois E2E com axe passam com 0 violações graves ou críticas. Contraste AA em todos os pares e AAA no texto. `role="timer"`, `aria-pressed` nos toggles, `aria-label` nas reações, foco em papel visível. |
| Movimento | 8,5 | Quatro momentos assinados; o resto é cenário lento. Medido: 0 animações infinitas com movimento reduzido. Transições com propriedades declaradas. |
| Sigilo dos jogadores | 9,5 | `secrecy.test.tsx` garante que o HTML do espião não contém nenhum nome de local nem `data-location`. O local do investigador só entra no DOM da própria carta. |
| Funcionalidade preservada | 9,5 | `npm run check`: shared 18, backend 98 (6 ignorados que precisam de Postgres local), frontend 37. Os E2E de partida completa com 5 jogadores e de modos/acessibilidade passam sem mudar nenhuma regra. |
| Desempenho | 8 | Quatro pacotes de fonte (Geist, Geist Mono, Rubik, Instrument Serif) viraram um só (`@fontsource-variable/archivo`); nenhuma outra dependência entrou. Cenário em SVG e CSS, desligável com `.kz-lite`. O cenário animado ainda custa algum processamento em aparelhos fracos sem a classe. |
| **Geral** | **8,7** | |

Próximos passos sugeridos: transformar os hex de hover em tokens, aplicar `.kz-lite` automaticamente quando `navigator.hardwareConcurrency` for baixo e capturar a sala de espera em 768 px nos testes visuais.
