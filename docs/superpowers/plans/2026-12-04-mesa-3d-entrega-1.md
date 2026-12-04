# Mesa 3D — Entrega 1 (beta) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Opção "Mesa 3D (beta)" na investigação que troca a mesa 2D pela sala 3D do protótipo, ligada à partida real.

**Architecture:** Motor three.js em TypeScript sem React (`table3d/engine/`) com uma API pequena (`createTableWorld`); `Table3D.tsx` tem as mesmas props de `TableScene`, carrega sob demanda e desenha etiquetas/botões em HTML sobre a cena usando posições projetadas pelo motor.

**Tech Stack:** three.js (npm), React 18, Vite 8, Vitest, Playwright (e2e).

**Spec:** `docs/superpowers/specs/2026-12-04-mesa-3d-design.md`

## Global Constraints

- Nada no 3D lê papel/local do jogador.
- three.js só no pedaço carregado sob demanda; o pedaço de entrada não pode importar `three`.
- CSP inalterada (`script-src 'self'`), sem recursos externos (texturas geradas em canvas).
- Textos da interface em português, sentence case.
- Opção desligada por padrão; chave `kaizze.table3d`.

## Review Focus

- Jogador sai/entra no meio da partida: os lugares são refeitos sem vazar memória (geometrias/materiais descartados).
- Aparelho sem WebGL: a opção não aparece e a mesa 2D segue funcionando.
- Trocar de aba / redimensionar / girar o celular: canvas acompanha, etiquetas não ficam deslocadas.
- 10 jogadores no celular em retrato: todos os lugares visíveis e tocáveis.
- Desmontar o componente (fim da investigação): laço de render para, contexto WebGL liberado.

---

### Task 1: Base pura — lugares, mapa de avatares, preferência e WebGL

**Files:**
- Create: `frontend/src/components/game/table3d/layout.ts`
- Create: `frontend/src/components/game/table3d/avatars3d.ts`
- Create: `frontend/src/lib/webgl.ts`
- Modify: `frontend/src/lib/storage.ts` (chave `kaizze.table3d`)
- Test: `frontend/src/__tests__/table3d.test.ts`

**Interfaces — Produces:**
- `seatOrder<T extends { id: string }>(players: T[], myId: string): T[]` (eu primeiro, depois a ordem da sala)
- `seatPositions(n: number, portrait: boolean): { x: number; z: number; face: number }[]`
- `BODY_FOR: Record<AvatarId | 'agente', BodyKind>` com `BodyKind = 'agente' | 'zorg' | 'floco' | 'cavaleira' | 'arcano' | 'kitsune' | 'k7' | 'provisorio'`
- `hasWebGL(): boolean`
- `storage.table3d.get(): boolean` / `set(v: boolean)`

- [ ] Testes: `seatOrder` põe `myId` no índice 0 e mantém a ordem circular; `seatPositions(n)` devolve `n` lugares distintos com raio ≥ 1.35 e `face` apontando para o centro; todo `AVATAR_IDS` tem entrada em `BODY_FOR`; `storage.table3d.get()` é `false` sem valor salvo; `hasWebGL()` é `false` no jsdom.
- [ ] Rodar `npm test --workspace frontend` → falha (módulos ausentes).
- [ ] Implementar.
- [ ] Rodar → passa. Commit.

### Task 2: Motor 3D portado do protótipo

**Files:**
- Create: `frontend/src/components/game/table3d/engine/{kit.ts,characters.ts,room.ts,world.ts}`
- Modify: `frontend/package.json` (dependências `three`, `@types/three`)

**Interfaces — Produces (`world.ts`):**
```ts
export interface SeatInput { id: string; body: BodyKind; color: string; connected: boolean }
export interface TableWorld {
  setSeats(seats: SeatInput[]): void;          // refaz os lugares; descarta os antigos
  setTurn(askerId: string | null, targetId: string | null): void;
  setChoosable(ids: Set<string>): void;
  setCamera(mode: 'top' | 'pov'): void;
  setQuality(q: 'alta' | 'leve'): void;
  pick(clientX: number, clientY: number): string | null; // id do boneco sob o ponteiro
  aim(clientX: number, clientY: number): void; // olhar do meu boneco
  onFrame(cb: (tags: Record<string, { x: number; y: number; visible: boolean }>) => void): void;
  resize(): void;
  dispose(): void;
}
export function createTableWorld(canvas: HTMLCanvasElement): TableWorld;
```
- [ ] Portar `kit` (materiais, texturas em canvas, geometria, `bake`), `characters` (7 corpos + provisório pintado na cor do jogador, pernas sentadas), `room` (sala, mesa, luminária), `world` (cena, câmeras, laço, olhar, projeção das etiquetas, descarte).
- [ ] `npm run typecheck --workspace frontend` passa.
- [ ] Commit.

### Task 3: Componente `Table3D` e a opção beta

**Files:**
- Create: `frontend/src/components/game/table3d/Table3D.tsx`
- Modify: `frontend/src/components/game/screens/InvestigationScreen.tsx`
- Test: `frontend/src/__tests__/table3dToggle.test.tsx`

**Interfaces — Consumes:** Task 1 e Task 2. **Produces:** `default export Table3D(props: TableSceneProps)`.

- [ ] Teste: com `hasWebGL()` falso a opção "Mesa 3D (beta)" não aparece e a mesa 2D é renderizada; o pedaço de entrada não importa `three` (checagem de build na Task 4).
- [ ] Implementar `Table3D`: canvas + etiquetas (nome, "Você", bolha ?/!, reação em emoji, botão de anotação), botões de escolha quando `choosable`, cartão do turno sobre a cena, menu da mesa (De cima/Na cadeira, Alta/Leve).
- [ ] `InvestigationScreen`: interruptor acima da mesa; `React.lazy` + `Suspense` com a mesa 2D como fallback; `ErrorBoundary` que volta para 2D se o 3D falhar.
- [ ] Testes passam. Commit.

### Task 4: Verificação

- [ ] `npm test`, `npm run build` (confere que `three` só está num pedaço sob demanda), `npm run lint`.
- [ ] Rodar app local (backend + frontend), partida com 5 jogadores via Playwright com swiftshader, ligar a opção, capturar desktop e celular, conferir escolher alvo e anotações.
- [ ] Commit; pedir OK para push.
