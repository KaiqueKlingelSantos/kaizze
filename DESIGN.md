# KAIZZE — Design

Guia do sistema visual do KAIZZE. Antes de criar ou mudar uma tela, leia este documento. Os tokens ficam em `frontend/src/styles/index.css` (`@theme`). Quando o código e este texto discordarem, vale o código, e este texto deve ser corrigido.

## Identidade

Um de vocês não sabe onde está. O KAIZZE é dedução social na mesa: todos sabem o local, menos o infiltrado, e a conversa decide quem é quem. A interface precisa parecer **o próprio caso**, não um painel de SaaS com um jogo dentro.

Três coisas sustentam a marca:

1. **A cidade de noite.** Um azul-noite quente, janelas acesas e um disco voador cruzando o céu. É o fundo de tudo e nunca disputa atenção com o conteúdo.
2. **O documento.** Carta, ficha, placa e carimbo, feitos da mesma noite (`doc`), com contorno violeta e texto em luz fria. Não há papel bege: tudo combina com o fundo.
3. **A tarja.** A barra clara que cobre o local. É a assinatura do KAIZZE: o espião vê a tarja; o investigador vê a tarja se levantar.

## Direção: "Modern Social Mystery"

- A **partida** é uma mesa de interrogatório: mesa de madeira marrom, luz quente de luminária que segue quem pergunta e uma pasta no centro com a vez e o relógio.
- A **sala de espera** é uma fila de reconhecimento, com régua de altura (1,2–1,8 m) atrás dos jogadores.
- A **votação** é a identificação do suspeito: parede com régua, placas "Suspeito N" e um lacre de cera quando o voto é registrado.
- O **resultado** é o caso encerrado: carimbo CAPTURADO / ESCAPOU, o local revelado sob a tarja e o placar.
- O tom é de mistério leve, nunca de terror. Personagens arredondados, humor na reação e frases curtas.

O que evitamos de propósito: rótulos em caixa alta acima de cada título, índices "01 / 02" em coisas que não são sequência, textos com pontos médios entre itens, brilho neon, desfoque de vidro, cartões idênticos com a mesma sombra cinza e um degradê como decoração.

## Paleta e função de cada cor

Cada cor tem **um** trabalho. Quando uma cor aparece fora da sua função, a tela perde significado.

| Token | Hex | Função |
|---|---|---|
| `ink-950` | `#0c1433` | Noite: fundo do app, `theme-color`, manifest, fundo do símbolo |
| `ink-900 … ink-600` | `#111a3d` → `#2a3870` | Superfícies em alturas (painel, campo, borda forte) |
| `doc` / `doc-edge` | `#161f4a` / `#3b3a8c` | Documentos do jogo (carta, pasta da mesa, ficha, aviso): noite com contorno violeta |
| `fg` / `paper` | `#edf0fb` | Texto principal em luz fria; `paper` é o mesmo tom, usado em contornos e tintas translúcidas |
| `fg-muted` | `#b8bfdc` | Texto de apoio |
| `fg-subtle` | `#979fc6` | Legendas, metadados e a tarja do "Seu papel" |
| `ink-text` | `#0c1433` | Texto escuro sobre cores claras (cor do jogador, `warn`) |
| `brand` / `brand-light` | `#6a58ee` / `#a396ff` | **Marca e ação principal** (um botão violeta por tela); `brand-light` para destaques, foco, progresso e carimbos |
| `spy` / `spy-fill` | `#f38ad9` / `#b8309a` | **Segredo:** o que é do espião (papel, palpite, jogada secreta). Magenta, longe do violeta da marca |
| `danger` / `danger-fill` | `#ff7a7d` / `#c2343a` | **Lacre:** acusar, votar, expulsar, erro, relógio nos últimos 30 s (vez de perguntar: 10 s) |
| `ok` | `#4cc38a` | Confirmado, conectado, vitória dos investigadores |
| `warn` | `#ffb547` | Atenção (relógio no último minuto). O único laranja/amarelo do tema |
| Cor do jogador | `usePlayerColor(id)` | Identidade: faixa da placa, nome no chat e no histórico, linha de pergunta. Calculada só da lista atual (cor preferida pelo id, colisão resolvida por ordem de entrada), então todos os clientes veem a mesma cor |

Regras:

- **Uma família de cor.** Noite para fundos e documentos, luz fria para texto, violeta para marca e ação. Não existe papel bege nem amarelo de destaque (um teste em `design.test.ts` barra qualquer amarelo saturado além de `warn`).
- **Magenta nunca aparece para o investigador** como pista de quem é o espião. Ela marca o que o próprio espião vê ou faz. A tarja que esconde o "Seu papel" é neutra para todos.
- **Vermelho só para ações que não se desfazem** ou para perigo real.
- A cor do jogador nunca é o único sinal: sempre vem com o nome.

### Contraste (WCAG 2.1, sobre `ink-950` salvo indicação)

| Par | Razão |
|---|---|
| `fg` | 15,9 : 1 (13,9 sobre `doc`) |
| `fg-muted` | 9,9 : 1 |
| `fg-subtle` | 7,0 : 1 (6,1 sobre `doc`) |
| branco sobre `brand` | 4,9 : 1 |
| branco sobre `spy-fill` | 5,3 : 1 |
| branco sobre `danger-fill` | 5,5 : 1 |
| `brand-light` / `spy` / `danger` / `ok` | 7,2 / 8,1 / 7,2 / 8,1 : 1 |

Todos os pares de texto passam AA; os de texto normal passam AAA, exceto os botões (violeta, magenta e vermelho), que passam AA.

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

- **Raios:** `--radius-doc 3px` (documentos), `--radius-card 6px` (painéis), `--radius-control 8px` (botões e campos). A hierarquia está no raio: documento é quase reto e controles são macios.
- **Linhas:** `--line` (luz fria a 9 %) e `--line-strong` (16 %). Bordas são finas e azuladas, nunca cinza puro.
- **Sombras:** só onde existe objeto físico (carta, pasta, botão com degrau). Painéis não têm sombra.
- **Superfícies:** `.doc` é a superfície de documento (fundo `doc`, contorno `doc-edge`, texto `fg`, raio de documento). Painéis usam `ink-900`/`ink-850` com `--line`.
- **Alvos de toque:** no mínimo 44 × 44 px em tudo que é clicável na partida (reações, chat, enviar, menu). `touch-action: manipulation` em botões e links.
- **Espaço:** grade de 4 px; gutter lateral de 16 px no celular e 24–32 px no desktop.

## Componentes

| Componente | Arquivo | Notas |
|---|---|---|
| `Button` | `components/ui/Button.tsx` | `primary` (violeta, degrau), `secondary` (contorno claro), `ghost`, `signal` (magenta, espião), `danger` (lacre). `sm` 36 px, `md` 44 px, `lg` 48 px |
| `LogoMark` / `Wordmark` / `Logo` | `components/brand/Logo.tsx`, `mark.ts` | Símbolo "Infiltrado" (Noite): K claro, cópia violeta deslocada e a faixa do meio cortada para o lado, como um sinal interceptado. Cores fixas em `BRAND_MARK` para servir também no canvas e nos ícones (`scripts/icons.mjs` gera `favicon-k2.svg` e `icon-k2-*.png`; o `k2` evita ícone antigo em cache). Também é o selo do envelope e o topo do cartão de compartilhar |
| `CaseCard` / `TarjaText` | `components/game/CaseCard.tsx` | Documento girado −1,4°, com carimbo CONFIDENCIAL / SEM ACESSO. `TarjaText` é a tarja que se levanta (550 ms, `cubic-bezier(.65,0,.35,1)`) |
| `RoleCardFace` / `RoleCardBack` / `RolePeek` | `components/game/RoleCard.tsx` | Carta da noite com foto do local. O espião vê a tarja fixa sobre "Local desconhecido"; o investigador vê a tarja subir após 380 ms. `data-testid="location-name"` |
| `TableScene` / `Character` | `components/game/` | `WoodTable`: mesa de reunião em nogueira (degradê `#9a6443` → `#4a2d1a`), veios finos num SVG gerado uma vez com semente fixa, verniz (reflexo no alto), filete embutido a 5,5% da borda, espessura da frente em degradê e a marca KAIZZE gravada entre os lugares de cima. Tamanhos em `cqw`, então fica igual no celular e no computador. Marrom por escolha do jogo, mesmo com a noite violeta em volta. Luz quente de luminária que segue quem pergunta, pasta central com o relógio. Placa escura com faixa na cor do jogador |
| `Timer` / `CountdownBar` | `components/game/Timer.tsx` | Só linha e número (`font-code`). Violeta claro, depois `warn` no último minuto e `danger` nos últimos 30 s; o relógio da vez (pasta da mesa) e a `CountdownBar` ficam vermelhos nos últimos 10 s. `role="timer"` |
| `ReactionGlyph` / `ReactionBar` | `components/game/` | Ícones da marca dentro de um selo na cor do jogador, sem emoji |
| `WaxSeal` | `VotingScreen` | Lacre de cera com martelo; marca "Voto registrado" |
| `LocationsPanel` | `components/game/` | Duas colunas; cada local (ou campeão) tem o `LocationBadge` de 30 px ao lado do nome, que fica cinza quando riscado. O selo é decorativo (`aria-hidden`), o nome continua sendo o rótulo do botão; riscar usa `line-through decoration-danger`; o palpite do espião usa a mira magenta |
| `Confetti` | `components/game/` | Tiras em luz fria, violeta e magenta; some com movimento reduzido |
| Cartão de compartilhar | `lib/shareCard.ts` | Canvas com a mesma paleta, Archivo condensada e carimbo |
| `SpyPeek` | `components/brand/SpyPeek.tsx` | O espião 3D atrás da carta do caso no início. São 7 imagens prontas (`public/espiao/espiao-v1-0..6.webp`, 420×600, cerca de 16 KB cada; 0 olha para a esquerda, 3 de frente, 6 para a direita), sem 3D rodando no navegador. A cabeça segue o ponteiro (`lookFrame`, limitado por `requestAnimationFrame`). Fica com o pé na borda de cima da carta e desce uma fração da própria altura (`SPY_OFFSET`), então espia igual em qualquer tela. Investigador: chapéu e óculos por cima da carta (58% escondido); Espião: ele sobe até os ombros (40% escondido; 550 ms, mola leve). Decorativo: `aria-hidden`, `pointer-events-none`. Fotos de pessoas nunca entram no repositório, só as imagens renderizadas. Para trocar o boneco, gere de novo as 7 imagens com a mesma ordem e tamanho e mude o `v1` do nome para não pegar cache |
| Pergunta da vez | `pages/Landing.tsx` (`TurnQuestionStrip`), `lib/turnQuestions.ts` | Substitui a faixa de locais que rolava sem parar. Mostra uma pergunta de exemplo por vez (quem pergunta, para quem, a pergunta e a resposta). Troca a cada 5 s, pausa com o mouse ou o foco em cima e não troca sozinha com movimento reduzido. Botões de 44 px "Pergunta anterior" / "Próxima pergunta"; só anuncia a troca (`aria-live="polite"`) quando foi a pessoa que mudou |

## Animação

O movimento existe para **mostrar o que mudou** ou **dar vida ao cenário**, nunca para enfeitar a entrada de cada bloco.

- **Momentos assinados:** a tarja se levantando (revelação e resultado), o carimbo caindo (`kz-stamp`), o lacre de cera (escala 1,35 → 1 em 350 ms) e a luz da luminária indo até quem pergunta (600 ms).
- **Cenário vivo** (`kz-*` em `index.css`): janelas piscando, estrelas, chuva, poeira, disco voador. Todos são lentos (4–42 s) e ficam atrás do conteúdo.
- **O espião do início** só se mexe em resposta à pessoa: vira a cabeça para o ponteiro e sobe quando ela escolhe "Espião". Com movimento reduzido ele troca de posição sem transição.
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
- **Início no celular:** título, carta do caso, botões, texto e chips, nessa ordem. No desktop, título e carta lado a lado. O espião fica no canto direito da carta (132 px no celular, 196 px a partir de `sm`). O aviso "Acordando o servidor…" não aparece no início nem nas páginas de texto (`lib/wakeNotice.ts`), porque elas não usam o servidor e ele cobriria o título e a escolha Investigador/Espião fica à esquerda, para não se cruzarem.
- **Partida no celular:** a mesa ocupa a largura toda, a pasta central tem `w-[78%]` e o painel de locais/chat/histórico vira abas abaixo. No desktop, a mesa fica à esquerda e o painel lateral (relógio, papel, locais) à direita.
- **Sala de espera:** os rótulos da régua de altura só aparecem a partir de `sm`; no celular os personagens quebram em linhas, mantendo a fila.
- **Carimbos e selos** usam posição diferente no celular (`left-[30%]`/`left-[34%]`) para não sair da tela.
- Alturas usam `100dvh`, não `100vh`.

## Padrão para telas novas

1. **Escolha a metáfora.** Que objeto do caso esta tela é: ficha, placa, carta, pasta, mural? Se não for nenhum, use um painel `ink-900` simples.
2. **Um violeta.** Decida qual é a ação principal. Ela é `Button variant="primary"`; o resto é `secondary` ou `ghost`.
3. **Informação do jogo vai no documento** (`.doc`, texto `fg`). Controles ficam direto na noite.
4. **Segredos:** se algo só uma pessoa pode ver, renderize no cliente dela e nunca coloque o valor em atributo, `title` ou texto oculto. Cubra com `TarjaText` quando fizer sentido. Teste como em `__tests__/secrecy.test.tsx`.
5. **Título** com `h1`/`h2` (já vem condensado), em caixa de frase, sem rótulo acima.
6. **Verifique** em 320, 375, 768, 1280 e 1440 px; com movimento reduzido; teclado (foco visível); `npm run check` e `npm run test:e2e` (axe sem violações graves ou críticas).
7. **Textos:** verbo no botão ("Criar sala", "Confirmar voto"), o mesmo nome do começo ao fim do fluxo, reticências "…" em placeholders e carregamento, erro que diz o que fazer.

## Notas (0–10) com evidência

Avaliação do redesign no branch `redesign`, em 03/12/2026.

| Critério | Nota | Evidência |
|---|---|---|
| Identidade própria | 9 | Cidade de noite, documento e tarja aparecem do início ao cartão de compartilhar. O símbolo "Infiltrado" (K com cópia violeta e corte deslocado) é o mesmo no cabeçalho, no ícone do app, no selo do envelope e no cartão de compartilhar. Nenhum componente parece de kit pronto. |
| Coerência do sistema | 9 | Uma família de cor (noite, luz fria, violeta), três raios por hierarquia e cores com função única; papel bege e amarelo saíram de cartas, pasta, placas, carimbos e botões em 04/12. `design.test.ts` barra amarelo saturado e confere que `.doc` é noite. Uma varredura trocou `white/` por `paper/`, `font-mono` por `font-code` e removeu `backdrop-blur` de todas as telas secundárias. Ainda há alguns hex soltos em estados de hover dos botões. |
| Hierarquia e clareza | 8,5 | Um CTA violeta por tela (o "Jogar" do cabeçalho virou secundário no perfil). Pasta central da mesa diz de quem é a vez. Relógio muda de cor em 1 min e 30 s; o da vez, em 10 s. |
| Mobile | 8,5 | Varredura de 320 a 1440 px em `/` e `/jogar` e capturas da partida em 320/375/1280 sem rolagem lateral. Alvos de 44 px na partida. A régua da sala de espera some no celular, o que é uma perda aceita. |
| Acessibilidade | 8,5 | Os três E2E com axe passam com 0 violações graves ou críticas. Contraste AA em todos os pares e AAA no texto. `role="timer"`, `aria-pressed` nos toggles, `aria-label` nas reações, foco visível. |
| Movimento | 8,5 | Quatro momentos assinados; o resto é cenário lento. Medido: 0 animações infinitas com movimento reduzido. Transições com propriedades declaradas. |
| Sigilo dos jogadores | 9,5 | `secrecy.test.tsx` garante que o HTML do espião não contém nenhum nome de local nem `data-location`. O local do investigador só entra no DOM da própria carta. |
| Funcionalidade preservada | 9,5 | `npm run check`: shared 18, backend 98 (6 ignorados que precisam de Postgres local), frontend 55. Os E2E de partida completa com 5 jogadores, de modos/acessibilidade e de League of Legends passam sem mudar nenhuma regra. |
| Desempenho | 8 | Quatro pacotes de fonte (Geist, Geist Mono, Rubik, Instrument Serif) viraram um só (`@fontsource-variable/archivo`); nenhuma outra dependência entrou. Cenário em SVG e CSS, desligável com `.kz-lite`. O cenário animado ainda custa algum processamento em aparelhos fracos sem a classe. |
| **Geral** | **8,8** | |

Próximos passos sugeridos: transformar os hex de hover em tokens, aplicar `.kz-lite` automaticamente quando `navigator.hardwareConcurrency` for baixo e capturar a sala de espera em 768 px nos testes visuais.
