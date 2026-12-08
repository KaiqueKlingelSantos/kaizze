import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Settings2 } from 'lucide-react';
import type { PublicPlayer, TurnState } from '@kaizze/shared';
import type { Note } from '@/components/game/TableScene';
import { Bubble } from '@/components/game/Character';
import { ReactionGlyph } from '@/components/game/ReactionGlyph';
import { Segmented } from '@/components/ui/primitives';
import { useCountdown } from '@/hooks/useCountdown';
import { usePlayerColors } from '@/hooks/usePlayerColor';
import { cn, formatClock } from '@/lib/cn';
import { sfx } from '@/lib/sfx';
import { storage } from '@/lib/storage';
import { useGame } from '@/store/game';
import { BODY_FOR } from './avatars3d';
import { seatOrder } from './layout';
import { createTableWorld, type CameraMode, type Quality, type TableWorld } from './engine/world';
import { askBanner } from './askBeat';
import { denseTags, spreadTags, type TagBox } from './tagLayout';

export interface Table3DProps {
  players: PublicPlayer[];
  turn: TurnState;
  myId: string;
  choosable: Set<string>;
  onChoose: (id: string) => void;
  notes: Record<string, Note>;
  onToggleNote: (id: string) => void;
  headline: React.ReactNode;
  subline: React.ReactNode;
  /** O 3D não deu certo neste aparelho: quem chamou volta para a mesa 2D. */
  onFail: () => void;
}

const FALLBACK_COLOR = '#a396ff';

/** Mesa de interrogatório em 3D: os bonecos sentados num escritório de detetive. */
export default function Table3D({ players, turn, myId, choosable, onChoose, notes, onToggleNote, headline, subline, onFail }: Table3DProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<TableWorld | null>(null);
  const tagRefs = useRef(new Map<string, HTMLDivElement>());
  const failRef = useRef(onFail);
  failRef.current = onFail;
  const chooseRef = useRef({ choosable, onChoose });
  chooseRef.current = { choosable, onChoose };

  const colors = usePlayerColors();
  const reactions = useGame((s) => s.reactions);
  const [view, setView] = useState(() => storage.table3dView.get());
  const [menu, setMenu] = useState(false);
  const turnLeft = useCountdown(turn.endsAt);

  const ordered = useMemo(() => seatOrder(players, myId), [players, myId]);
  const [width, setWidth] = useState(0);
  const dense = denseTags(players.length, width);
  const seatInput = useMemo(
    () => ordered.map((p) => ({ id: p.id, body: BODY_FOR[p.avatar], color: colors[p.id] ?? FALLBACK_COLOR, connected: p.connected })),
    [ordered, colors],
  );

  // Cria o mundo uma vez; descarta tudo ao sair.
  useEffect(() => {
    const canvas = canvasRef.current, wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    let world: TableWorld;
    try {
      world = createTableWorld(canvas);
    } catch {
      failRef.current();
      return;
    }
    worldRef.current = world;
    world.onContextLost(() => failRef.current());
    world.onFrame((tags) => {
      const w = wrap.clientWidth;
      const boxes: TagBox[] = [];
      for (const [id, el] of tagRefs.current) {
        const t = tags[id];
        if (!t || !t.visible) {
          el.style.visibility = 'hidden';
          continue;
        }
        el.style.visibility = '';
        // Pixels inteiros: a etiqueta não fica tremendo com a respiração do boneco.
        // Presa dentro da mesa: na câmera da cadeira, quem está no fundo não invade o título.
        const h = el.offsetHeight, ew = el.offsetWidth, half = ew / 2;
        const x = Math.round(Math.min(Math.max(t.x, half + 4), w - half - 4));
        const y = Math.round(Math.max(t.y, h + 4));
        boxes.push({ id, x, y, w: ew, h, rank: t.depth });
      }
      // Mesa cheia: as etiquetas de trás se amontoam na perspectiva; a de trás sobe e ninguém some.
      for (const [id, p] of spreadTags(boxes, 4)) {
        const el = tagRefs.current.get(id);
        const tf = `translate(${p.x}px, ${Math.round(p.y)}px) translate(-50%, -100%)`;
        if (el && el.style.transform !== tf) el.style.transform = tf;
      }
    });
    const ro = new ResizeObserver(() => {
      world.resize();
      setWidth(wrap.clientWidth);
    });
    ro.observe(wrap);
    let onScreen = true;
    const sync = () => world.setActive(onScreen && document.visibilityState === 'visible');
    const io = new IntersectionObserver(([e]) => {
      onScreen = !!e?.isIntersecting;
      sync();
    });
    io.observe(wrap);
    document.addEventListener('visibilitychange', sync);
    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  useEffect(() => worldRef.current?.setSeats(seatInput), [seatInput]);
  useEffect(() => worldRef.current?.setTurn(turn.askerId, turn.targetId), [turn.askerId, turn.targetId, seatInput]);
  useEffect(() => worldRef.current?.setChoosable(choosable), [choosable]);
  useEffect(() => {
    worldRef.current?.setCamera(view.cam);
    if (view.q) worldRef.current?.setQuality(view.q);
    storage.table3dView.set(view);
  }, [view]);

  const focusKey = turn.targetId ? `${turn.turnCount}-${turn.targetId}` : null;
  // Anúncio grande no meio da cena por uns segundos: quem pergunta para quem (some sozinho; a faixa de cima continua).
  const [shout, setShout] = useState<string | null>(null);
  useEffect(() => {
    if (!focusKey) return setShout(null);
    sfx.spotlight();
    setShout(focusKey);
    const id = setTimeout(() => setShout(null), 2800);
    return () => clearTimeout(id);
  }, [focusKey]);
  const nick = (id: string) => players.find((p) => p.id === id)?.nickname ?? '?';
  const banner = shout === focusKey ? askBanner(turn.askerId, turn.targetId, myId, nick) : null;

  // Ponteiro: mexer faz meu boneco olhar; arrastar gira a câmera; tocar num boneco escolhe quem responde.
  const down = useRef<{ x: number; y: number; lx: number; ly: number; moved: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    down.current = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
    worldRef.current?.aim(e.clientX, e.clientY);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const w = worldRef.current;
    if (!w) return;
    w.aim(e.clientX, e.clientY);
    const d = down.current;
    if (!d) return;
    w.drag(e.clientX - d.lx, e.clientY - d.ly);
    d.lx = e.clientX;
    d.ly = e.clientY;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.moved = true;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = down.current;
    down.current = null;
    if (!d || d.moved) return;
    const id = worldRef.current?.pick(e.clientX, e.clientY);
    const { choosable: can, onChoose: choose } = chooseRef.current;
    if (id && can.has(id)) choose(id);
  };

  const setCam = (cam: CameraMode) => setView((v) => ({ ...v, cam }));
  const setQ = (q: Quality) => setView((v) => ({ ...v, q }));

  return (
    <div className="mx-auto w-full max-w-[900px] overflow-hidden rounded-[var(--radius-card)] bg-ink-950 ring-1 ring-paper/10">
      {/* Andamento do turno numa faixa acima da cena (não tampa nenhum boneco) */}
      <div className="flex min-h-[56px] items-center gap-3 border-b border-paper/10 px-4 py-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${turn.turnCount}-${turn.targetId ?? 'choose'}`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="min-w-0 flex-1"
          >
            <div className={cn('font-display font-extrabold leading-tight', turn.question ? 'text-[15px] sm:text-[17px]' : 'text-[16px] sm:text-[19px]')}>{headline}</div>
            <div className="text-[13px] text-fg-subtle">{subline}</div>
          </motion.div>
        </AnimatePresence>
        {turn.endsAt !== null && (
          <div className={cn('shrink-0 rounded-full px-2.5 py-0.5 font-code text-[12.5px]', turnLeft <= 10_000 ? 'bg-danger-fill text-white' : 'bg-ink-900 text-fg ring-1 ring-brand-light/40')}>
            {formatClock(turnLeft)}
          </div>
        )}
      </div>
    <div ref={wrapRef} className="relative aspect-[4/5] w-full sm:aspect-[16/10]">
      <canvas
        ref={canvasRef}
        aria-hidden
        className="absolute inset-0 size-full touch-pan-y select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (down.current = null)}
        onPointerLeave={() => (down.current = null)}
      />

      {/* Etiquetas sobre a cabeça de cada boneco (posição vem da cena a cada quadro) */}
      <div className="pointer-events-none absolute inset-0">
        {ordered.map((p) => {
          const isAsker = p.id === turn.askerId;
          const isTarget = p.id === turn.targetId;
          const can = choosable.has(p.id);
          const note = notes[p.id];
          const color = colors[p.id] ?? FALLBACK_COLOR;
          const reaction = reactions[p.id];
          const label = p.id === myId ? 'Você' : p.nickname;
          return (
            <div
              key={p.id}
              ref={(el) => {
                if (el) tagRefs.current.set(p.id, el);
                else tagRefs.current.delete(p.id);
              }}
              className="absolute left-0 top-0 flex flex-col items-center gap-1 will-change-transform"
              style={{ visibility: 'hidden' }}
            >
              <AnimatePresence>
                {reaction && (
                  <motion.span key={reaction.key} initial={{ scale: 0.4, y: 8, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ opacity: 0, y: -10 }}>
                    <ReactionGlyph reaction={reaction.emoji} size={30} color={color} />
                  </motion.span>
                )}
              </AnimatePresence>
              {(isAsker || isTarget) && !reaction && <Bubble color={color}>{isAsker ? '?' : '!'}</Bubble>}
              <div className="pointer-events-auto flex items-center gap-1">
                {p.id !== myId && (
                  <button
                    type="button"
                    onClick={() => onToggleNote(p.id)}
                    className={cn(
                      'grid place-items-center rounded-full font-bold ring-2 ring-ink-950 transition-colors',
                      dense ? 'size-6 text-[11px]' : 'size-7 text-[12px]',
                      note === 'suspect' && 'bg-danger-fill text-white',
                      note === 'trusted' && 'bg-ok text-ink-950',
                      !note && 'bg-ink-700 text-fg-subtle',
                    )}
                    title={note === 'suspect' ? 'Suspeito (só você vê)' : note === 'trusted' ? 'Confiável (só você vê)' : 'Anotar: suspeito ou confiável'}
                    aria-label={`Anotação sobre ${p.nickname}`}
                  >
                    {note === 'suspect' ? '!' : note === 'trusted' ? '✓' : '?'}
                  </button>
                )}
                {can ? (
                  <button
                    type="button"
                    onClick={() => onChoose(p.id)}
                    aria-label={`Perguntar para ${p.nickname}`}
                    className={cn('relative rounded-full bg-ink-950/90 font-bold ring-2 ring-brand-light/80', dense ? 'px-2 py-0.5 text-[12px]' : 'px-2.5 py-1 text-[13px]')}
                    style={{ color }}
                  >
                    <span aria-hidden className="kz-pulse-ring pointer-events-none absolute inset-0 rounded-full ring-4 ring-brand-light/70" />
                    <span className={cn('block', dense && 'max-w-[84px] truncate')} title={dense ? label : undefined}>{label}</span>
                  </button>
                ) : (
                  <span
                    className={cn(
                      'flex items-baseline rounded-full bg-ink-950/85 font-bold ring-1 ring-paper/15',
                      dense ? 'px-2 py-0.5 text-[12px]' : 'px-2.5 py-1 text-[13px]',
                      !p.connected && 'opacity-60',
                    )}
                    style={{ color }}
                  >
                    <span className={cn('block', dense && 'max-w-[84px] truncate')} title={dense ? label : undefined}>{label}</span>
                    {!p.connected && <span className="ml-1 text-[11px] font-semibold text-fg-subtle">fora</span>}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Anúncio da pergunta: os dois nomes, nas cores de cada um, com uma seta entre eles */}
      <AnimatePresence>
        {banner && turn.targetId && (
          <motion.div
            key={shout}
            role="status"
            initial={{ opacity: 0, scale: 0.85, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            className="pointer-events-none absolute inset-x-3 top-[38%] mx-auto w-fit max-w-[calc(100%-24px)] -translate-y-1/2 rounded-[16px] bg-ink-950/90 px-4 py-3 text-center ring-1 ring-paper/15 backdrop-blur-sm sm:px-6"
          >
            <div className="flex flex-wrap items-baseline justify-center gap-x-2 font-display text-[22px] font-extrabold leading-tight sm:text-[30px]">
              <span className="max-w-full truncate" style={{ color: colors[turn.askerId] ?? FALLBACK_COLOR }}>{banner.from}</span>
              <span className="text-[15px] font-bold text-fg-muted sm:text-[18px]">pergunta para</span>
              <span className="max-w-full truncate" style={banner.who === 'target' ? undefined : { color: colors[turn.targetId] ?? FALLBACK_COLOR }}>
                {banner.to}
                {banner.who === 'target' && '!'}
              </span>
            </div>
            {banner.who === 'target' && <div className="mt-1 text-[13px] font-semibold text-fg-muted sm:text-[14px]">Sua vez de responder, sem entregar o local.</div>}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ajustes da mesa: câmera e qualidade (embaixo, longe das etiquetas de quem está no fundo) */}
      <div className="absolute bottom-3 right-3 flex flex-col-reverse items-end gap-2">
        <button
          type="button"
          onClick={() => setMenu((m) => !m)}
          aria-expanded={menu}
          aria-label="Ajustes da mesa"
          className="grid size-10 place-items-center rounded-full bg-ink-950/85 text-fg-muted ring-1 ring-paper/15 hover:text-fg"
        >
          <Settings2 className="size-4" />
        </button>
        {menu && (
          <div className="grid w-max gap-2 rounded-[12px] bg-ink-950/95 p-2 ring-1 ring-paper/15">
            <Segmented value={view.cam} onChange={setCam} options={[{ value: 'top', label: 'De cima' }, { value: 'pov', label: 'Na cadeira' }]} />
            <Segmented
              value={view.q ?? (matchMedia('(pointer:coarse)').matches ? 'leve' : 'alta')}
              onChange={setQ}
              options={[{ value: 'alta', label: 'Alta' }, { value: 'leve', label: 'Leve' }]}
            />
          </div>
        )}
      </div>
    </div>
    </div>
  );
}
