# Redesign "Modern Social Mystery": plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplicar a identidade "cidade viva vista da sala de interrogatório" a todo o front do KAIZZE sem mudar regras, protocolo ou servidor.

**Architecture:** O redesign entra pelos tokens do Tailwind v4 (`@theme` em `frontend/src/styles/index.css`), que já alimentam quase todos os componentes; depois ajusta primitivas, marca, personagens, cenários e as telas principais. Uma função pura dá a cor de cada jogador a partir de `joinedAt`. Tudo é front-end.

**Tech Stack:** React 18, Vite 8, Tailwind v4, motion, Lucide, Zustand, Vitest, Playwright + axe (scripts E2E).

**Spec:** `docs/superpowers/specs/2026-12-03-redesign-modern-social-mystery-design.md`

## Global Constraints

- Nenhuma mudança em `backend/`, em `shared/` (incluindo `REACTIONS`) ou no protocolo de socket.
- Única dependência nova: `@fontsource-variable/archivo`. Remover `@fontsource-variable/geist`, `@fontsource-variable/geist-mono`, `@fontsource-variable/rubik` e `@fontsource/instrument-serif` quando não houver mais import.
- CSP atual (`font-src 'self'`) continua valendo: nada de Google Fonts.
- Contraste de texto ≥ 4,5:1; alvos de toque ≥ 44px no celular.
- Amarelo `#FFC547` só na marca e em **um** botão principal por tela, sempre com texto `#1A1405`.
- Ultravioleta só para segredo/espião; lacre só para acusação, voto, tempo acabando e erro.
- `prefers-reduced-motion` e `.kz-lite` param toda animação contínua; nenhuma animação atrasa input.
- Textos da interface em português, voz ativa, sem caixa-alta em rótulos.
- `npm run check` verde ao fim de cada tarefa; commit por tarefa, autor `KaiqueKlingelSantos@users.noreply.github.com`.

## Review Focus

- Espião em qualquer tela nova (carta, tarja, abas do celular, card de resultado): nunca ver nem inferir o local antes do fim. Teste na Tarefa 9.
- Sala com 10 jogadores: dez cores distintas e estáveis quando alguém sai e entra. Teste na Tarefa 2.
- Celular 320px: sem rolagem lateral, carta e ações visíveis sem rolar na partida. Verificação na Tarefa 12.
- Redução de movimento ligada: nave, estrelas e tarja param no estado final, conteúdo legível. Verificação na Tarefa 6 e na 12.
- Jogador desconectado ou anfitrião trocado durante a partida: cor e placa continuam certas. Teste na Tarefa 2.

---

### Task 1: Tokens, fonte e base visual

**Files:**
- Modify: `frontend/src/styles/index.css`, `frontend/package.json`, `package-lock.json`
- Test: `frontend/src/__tests__/design.test.ts`

**Interfaces:**
- Produces: tokens `--color-ink-950…600` (noite), `--color-paper`, `--color-paper-dim`, `--color-ink-text` (`#13262B`), `--color-brand` (`#FFC547`), `--color-brand-deep` (`#D99A1E`), `--color-on-brand` (`#1A1405`), `--color-violet*` (ultravioleta), `--color-danger*` (lacre), `--color-ok`, `--radius-card: 6px`, `--radius-control: 8px`, `--radius-doc: 3px`; `--font-sans` e `--font-display` = Archivo; utilitárias `.font-display` (wdth 70, peso 800) e `.font-code` (wdth 125, peso 700, `letter-spacing: .08em`, `tabular-nums`). `--color-signal*` passa a apontar para o amarelo da marca (texto/realce) para não quebrar usos existentes; `--color-signal-fill` = `#FFC547`.

- [ ] **Step 1: Teste de contraste dos tokens**

`design.test.ts` lê `index.css` com `fs`, extrai os hex de `@theme` e verifica com uma função `contrast(a, b)` (WCAG): `fg`, `fg-muted`, `fg-subtle` ≥ 4,5 sobre `ink-950` e `ink-850`; `ink-text` ≥ 4,5 sobre `paper`; `on-brand` ≥ 4,5 sobre `brand`; branco ≥ 4,5 sobre `violet-fill` e `danger-fill`.

- [ ] **Step 2: Rodar e ver falhar** — `npm test --workspace frontend -- design` → FAIL (tokens `brand`, `ink-text` ausentes).
- [ ] **Step 3: Instalar Archivo e reescrever `@theme`** com os valores da tabela de cores da spec; `body` sem o padrão de estrelas (o céu vem do cenário), fundo `ink-950`; `:focus-visible` com contorno papel; `.redact` em ultravioleta liso; `.surface` com raio 6px e borda `--line-strong`, sem sombra; remover imports de Geist/Rubik e as dependências não usadas (`grep` antes).
- [ ] **Step 4: Rodar** `npm test --workspace frontend -- design` → PASS; `npm run typecheck` → sem erros.
- [ ] **Step 5: Commit** `git commit -m "Redesign: tokens, Archivo e base visual"`

### Task 2: Cor do jogador

**Files:**
- Create: `frontend/src/lib/playerColor.ts`
- Test: `frontend/src/__tests__/playerColor.test.ts`

**Interfaces:**
- Produces: `PLAYER_COLORS: readonly string[]` (10 cores, nesta ordem: `#FF6B5B`, `#FFB547`, `#A8E063`, `#3DDC97`, `#4CC9F0`, `#5B8CFF`, `#A78BFA`, `#FF7AC6`, `#E3C796`, `#E25CF0`); `playerColors(players: Pick<PublicPlayer,'id'|'joinedAt'>[]): Record<string, string>`; hook `usePlayerColor(id?: string): string | undefined` lendo `useGame`.

- [ ] **Step 1: Testes** — `playerColors` dá cores distintas a 10 jogadores; ordem por `joinedAt` (empate por `id`), independente da ordem do array; um jogador que sai não muda a cor dos que ficaram (o 11º índice reutiliza a menor cor livre); cada cor tem contraste ≥ 4,5 sobre `#141E45`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** — atribuição gulosa por `joinedAt`, cada jogador fica com a menor cor livre.
- [ ] **Step 4: Rodar** → PASS.
- [ ] **Step 5: Commit** `"Cor estável por jogador"`

### Task 3: Primitivas e botões

**Files:**
- Modify: `frontend/src/components/ui/Button.tsx`, `primitives.tsx`, `Toast.tsx`, `Dialog.tsx`, `Menu.tsx`

**Interfaces:**
- Consumes: tokens da Tarefa 1.
- Produces: variantes de `Button` inalteradas na API (`primary` amarelo com texto `on-brand` e degrau `brand-deep`; `secondary` contorno papel 22%; `ghost`; `signal` = ultravioleta (jogada do espião); `danger` = lacre); raios `rounded-[8px]`; altura `md` 44px. `Field` com foco em papel; `mono` passa a usar `.font-code`. `Toast` em papel com texto tinta. `Tag` em pílula 1px.

- [ ] **Step 1:** Ajustar classes; procurar `text-white` sobre `bg-signal*` em todo o front (`grep -rn "bg-signal" src`) e trocar por `text-on-brand`.
- [ ] **Step 2: Verificar** `npm run check` → verde; screenshot rápido da landing e da sala em 1280 e 375.
- [ ] **Step 3: Commit** `"Primitivas no sistema novo"`

### Task 4: Marca

**Files:**
- Modify: `frontend/src/components/brand/Logo.tsx`, `frontend/public/favicon.svg`, `icon-192.png`, `icon-512.png`
- Create: `scripts/icons.mjs` (gera os PNGs a partir do SVG com Playwright)

**Interfaces:**
- Produces: `LogoMark` = tile azul-noite raio 12/64 com o K do wordmark (haste e perna em papel, braço superior `#FFC547`, escala 1,5; braço = `M4.6 10.2 12.8 0h5.4L9.4 10.4 6.6 13.9 4.6 16.3z`, perna = `M9.4 10.4 18.4 24H13L6.6 13.9z`); `Wordmark` com diagonais `#FFC547` (como hoje) e letras `currentColor`; API e nomes inalterados.

- [ ] **Step 1:** Redesenhar `LogoMark`; atualizar `favicon.svg`; rodar `node scripts/icons.mjs` e conferir dimensões 192/512.
- [ ] **Step 2: Verificar** `npm run check`.
- [ ] **Step 3: Commit** `"Marca: símbolo K e ícones"`

### Task 5: Personagens em retrato de suspeito

**Files:**
- Modify: `frontend/src/components/brand/characters.tsx`, `frontend/src/components/brand/Avatar.tsx`
- Create: `scripts/characters-sheet.mjs` (folha com os 20 retratos para revisão visual)

**Interfaces:**
- Produces: `CHARACTERS` com as mesmas chaves, nomes, grupos; `bg` de cada um troca para tons da noite; `art` redesenhada. Kitsu e Agente seguem os desenhos aprovados no painel.

- [ ] **Step 1:** Redesenhar os 20 em lotes de 5, cada forma com lado iluminado e plano de sombra, três tons, olhos sem brilho; gerar a folha e conferir silhueta contra a versão antiga.
- [ ] **Step 2: Verificar** `npm run check` e a folha em 2x.
- [ ] **Step 3: Commit** por lote `"Personagens: lote N no traço novo"`

### Task 6: Cenários vivos

**Files:**
- Modify: `frontend/src/components/brand/Backdrops.tsx`, `frontend/src/styles/index.css` (keyframes `kz-*`)

**Interfaces:**
- Produces: `Backdrop` com a mesma API; cena `city` redesenhada (céu `#0A1232→#18205A→#3B2470`, brilho coral no horizonte, lua chapada com plano de sombra, prédios em 3 camadas com alturas 130–250/90–200/45–120 de 600, janelas `#FFD27A`, letreiros em contorno, antenas, holofotes, disco voador chapado); `city-dawn` para resultado; `interrogation` passa a ter janela para a cidade (com a nave) e a luminária; `office`/`stage` recoloridos na paleta nova.

- [ ] **Step 1:** Reescrever `CityScene` e `InterrogationScene`; recolorir as outras.
- [ ] **Step 2: Verificar** com Playwright: 1280 e 375, com e sem `reducedMotion: 'reduce'` (nenhum elemento com `animation-name` diferente de `none` ativo no modo reduzido em `.kz-lite`).
- [ ] **Step 3: Commit** `"Cenários: cidade viva e sala com janela"`

### Task 7: Reações desenhadas

**Files:**
- Create: `frontend/src/components/game/ReactionGlyph.tsx`
- Modify: `ReactionBar.tsx`, `Character.tsx` (balão de reação)
- Test: `frontend/src/__tests__/reactions.test.ts`

**Interfaces:**
- Produces: `REACTION_META: Record<Reaction, { label: string; icon: LucideIcon }>` com rótulos "Pensando", "Rindo", "Chocado", "De olho", "Segredo", "Aplausos"; `ReactionGlyph({ reaction, size })`.

- [ ] **Step 1: Teste** — `REACTION_META` cobre todos os valores de `REACTIONS` e nenhum rótulo se repete.
- [ ] **Step 2:** Implementar com ícones Lucide (`Brain`, `Laugh`, `Zap`, `Eye`, `Lock`, `HandMetal` ou equivalentes existentes) em círculo na cor do jogador; `aria-label` "Reagir: <rótulo>".
- [ ] **Step 3: Rodar** testes → PASS; **Commit** `"Reações com ícones da marca"`

### Task 8: Início e Jogar

**Files:**
- Modify: `frontend/src/pages/Landing.tsx`, `frontend/src/pages/Play.tsx`, `frontend/src/components/game/IdentityForm.tsx`, `components/layout/SiteHeader.tsx`, `SiteFooter.tsx`

**Interfaces:**
- Consumes: `Backdrop scene="city"`, `Button`, `LogoMark`.
- Produces: `CaseCard({ role: 'investigator' | 'spy' })` em `frontend/src/components/game/CaseCard.tsx` (carta de local em papel, tarja ultravioleta/tinta com `scaleX` de origem à direita, 550ms) usada no hero com alternância Investigador/Espião (`aria-pressed`).

- [ ] **Step 1:** Hero: título "Um de vocês não sabe onde está.", texto de apoio, "Criar sala" (primary) e "Entrar com código" (secondary), `CaseCard` à direita no desktop e abaixo do título no celular; passos 1–4 da rodada.
- [ ] **Step 2: Verificar** screenshots 320/375/768/1280/1440 sem rolagem lateral; `npm run check`.
- [ ] **Step 3: Commit** `"Início e Jogar no sistema novo"`

### Task 9: Sala de espera e partida

**Files:**
- Modify: `screens/WaitingRoom.tsx`, `screens/InvestigationScreen.tsx`, `TableScene.tsx`, `RoleCard.tsx`, `LocationsPanel.tsx`, `Timer.tsx`, `PlayerRow.tsx`, `Character.tsx`, `ChatPanel.tsx`, `HistoryPanel.tsx`, `RoomHeader.tsx`
- Test: `frontend/src/__tests__/secrecy.test.tsx` (render com `react-dom/server`)

**Interfaces:**
- Consumes: `usePlayerColor`, `CaseCard`, `ReactionGlyph`.
- Produces: código da sala como etiqueta de papel (`.font-code`); fila com régua de altura e placa com faixa na cor do jogador; `RoleCard` usa a tarja do `CaseCard`; `LocationsPanel` em lista de duas colunas com risco ao tocar (mesmo estado de notas atual); `Timer` com variante linha (`variant="line"`, fica `danger` ≤ 30s, mantém `timerStage`).

- [ ] **Step 1: Teste de sigilo** — renderizar `RoleCard` com papel de espião e garantir que o HTML não contém o nome do local nem `data-location`; com investigador, contém.
- [ ] **Step 2: Rodar e ver falhar/passar** conforme o estado atual; ajustar.
- [ ] **Step 3:** Aplicar o layout do painel (desktop: cena à esquerda, caderno à direita; celular: cena, carta, abas Locais/Chat/Histórico, ações fixas embaixo).
- [ ] **Step 4: Verificar** `npm run check` e `npm run test:e2e` (com `up.sh`).
- [ ] **Step 5: Commit** `"Sala de espera e partida no sistema novo"`

### Task 10: Votação, última chance, revelação e resultado

**Files:**
- Modify: `screens/VotingScreen.tsx`, `LastChanceScreen.tsx`, `RevealScreen.tsx`, `ResultScreen.tsx`, `Scoreboard.tsx`, `ShareResult.tsx`, `frontend/src/lib/shareCard.ts`, `PhaseIntro.tsx`, `Confetti.tsx`

**Interfaces:**
- Produces: voto com marca de lacre que trava (`scale 1.35→1`, 350ms); revelação com tarja se retirando; resultado sobre `city-dawn`; card de compartilhar com a paleta e a fonte novas; confete trocado por papéis/carimbo (mantém `.kz-lite` e reduced motion).

- [ ] **Step 1:** Aplicar; manter textos e regras.
- [ ] **Step 2: Verificar** `npm run check`, `npm run test:e2e`.
- [ ] **Step 3: Commit** `"Votação e resultado no sistema novo"`

### Task 11: Telas secundárias e prévias

**Files:**
- Modify: `pages/Profile.tsx`, `pages/Legal.tsx`, `pages/NotFound.tsx`, `pages/Room.tsx`, `components/layout/AppHeader.tsx`, `WakeNotice.tsx`, `SettingsPanel.tsx`, `CosmeticsPanel.tsx`, `ProfileRecovery.tsx`, `Tutorial.tsx`, `HowToAsk.tsx`, `ErrorBoundary.tsx`, `frontend/public/og.jpg`, `frontend/index.html` (`theme-color`), `manifest.webmanifest`

- [ ] **Step 1:** Varredura de classes antigas (`rounded-2xl`, `font-mono`, `text-white` sobre amarelo, `#9db7ff`) e ajuste; `theme-color` `#0C1433`; regenerar `og.jpg` com `scripts/og-image.mjs`.
- [ ] **Step 2: Verificar** `npm run check`.
- [ ] **Step 3: Commit** `"Telas secundárias e prévias"`

### Task 12: Revisão, testes e DESIGN.md

**Files:**
- Create: `DESIGN.md`
- Modify: o que a revisão apontar

- [ ] **Step 1:** Revisão com `web-design-guidelines` (regras de `references/command.md`) e `emil-design-eng` sobre os arquivos alterados; corrigir.
- [ ] **Step 2:** Screenshots 320/375/768/1280/1440 das telas início, jogar, sala, partida, votação, resultado; com `reducedMotion: 'reduce'` também.
- [ ] **Step 3:** `npm run check` e `npm run test:e2e` (axe sem violações graves/críticas).
- [ ] **Step 4:** Escrever `DESIGN.md` (identidade, direção, paleta com funções, tipografia, sistema, componentes, animações, regras responsivas, padrão para telas novas) e notas 0–10 com evidência.
- [ ] **Step 5: Commit e push** `"Redesign: revisão e DESIGN.md"`
