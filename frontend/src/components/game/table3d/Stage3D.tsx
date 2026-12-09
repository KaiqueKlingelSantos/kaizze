import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { lineupFit, type Figure } from './stage3d';
import { createStage, type Stage, type StageMode, type StageTag } from './engine/stage';

export interface Stage3DProps {
  mode: StageMode;
  figures: Figure[];
  /** Fila: vagas abertas a marcar no chão (quem chama já limita, hoje a 4). */
  open?: number;
  /** Fila: o que vai embaixo dos pés de cada boneco (nome, título, botões). */
  renderTag?: (id: string) => ReactNode;
  /** Fila: o que vai em cima da cabeça (a coroa do anfitrião). */
  renderHead?: (id: string) => ReactNode;
  /** O 3D não deu certo neste aparelho: quem chamou volta para o 2D. */
  onFail: () => void;
  /** O 2D que fica na tela enquanto os shaders compilam (nunca um palco vazio). */
  placeholder?: ReactNode;
  /** Substitui as classes da caixa do palco (padrão: `relative w-full`). */
  className?: string;
}

/** Altura do palco da fila: uma fileira ou duas (a de trás num degrau). */
const LINEUP_H = { 1: 260, 2: 380 } as const;

/** Distância na tela até o vizinho mais perto na mesma fileira: a largura que o nome pode ter. */
function roomPx(tags: Record<string, StageTag>, ids: string[]): number {
  let best = 160;
  for (const a of ids)
    for (const b of ids) {
      const ta = tags[a], tb = tags[b];
      if (a < b && ta && tb && Math.abs(ta.footY - tb.footY) < 12) best = Math.min(best, Math.abs(ta.x - tb.x));
    }
  return Math.max(56, Math.floor(best) - 4);
}

function place(el: HTMLElement, t: StageTag | undefined, w: number, anchor: 'head' | 'foot') {
  if (!t || !t.visible) {
    el.style.visibility = 'hidden';
    return;
  }
  el.style.visibility = '';
  const half = el.offsetWidth / 2;
  // Pixels inteiros: a etiqueta não treme com a respiração do boneco.
  const x = Math.round(Math.min(Math.max(t.x, half + 2), w - half - 2));
  const tf =
    anchor === 'head'
      ? `translate(${x}px, ${Math.round(t.y)}px) translate(-50%, -100%)`
      : // Fila apertada (nome em duas linhas): a etiqueta sobe até os pés, para não descer sobre a cabeça da fileira da frente.
        `translate(${x}px, ${Math.round(t.footY) + (el.dataset.tight === 'true' ? -10 : 4)}px) translateX(-50%)`;
  if (el.style.transform !== tf) el.style.transform = tf;
}

/** Os bonecos 3D da escolha de personagem (busto) e da sala de espera (fila). */
export default function Stage3D({ mode, figures, open = 0, renderTag, renderHead, onFail, placeholder, className }: Stage3DProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const footRefs = useRef(new Map<string, HTMLDivElement>());
  const headRefs = useRef(new Map<string, HTMLDivElement>());
  const failRef = useRef(onFail);
  failRef.current = onFail;
  const [width, setWidth] = useState(0);
  const [ready, setReady] = useState(false);
  const figRef = useRef(figures);
  figRef.current = figures;

  const fit = mode === 'lineup' ? lineupFit(width || 1024, figures.length, open) : { cols: 1, open: 0, rows: 1 as const };

  // Cria o palco uma vez; descarta tudo ao sair.
  useEffect(() => {
    const host = hostRef.current, wrap = wrapRef.current;
    if (!host || !wrap) return;
    let stage: Stage;
    try {
      stage = createStage(host, mode);
    } catch {
      failRef.current();
      return;
    }
    stageRef.current = stage;
    stage.onContextLost(() => failRef.current());
    stage.onReady(() => setReady(true));
    stage.onFrame((tags) => {
      const w = wrap.clientWidth;
      const room = roomPx(tags, figRef.current.map((f) => f.id));
      const mw = `${room}px`;
      const tight = String(room < 90);
      for (const [id, el] of footRefs.current) {
        // Fila apertada: "Vaga aberta" vira "Vaga" e o nome quebra em duas linhas.
        if (el.dataset.tight !== tight) el.dataset.tight = tight;
        if (!id.startsWith('vaga-') && el.style.maxWidth !== mw) el.style.maxWidth = mw;
        place(el, tags[id], w, 'foot');
      }
      for (const [id, el] of headRefs.current) place(el, tags[id], w, 'head');
    });
    const ro = new ResizeObserver(() => {
      setWidth(wrap.clientWidth);
      stage.resize();
    });
    ro.observe(wrap);
    let onScreen = true;
    const sync = () => stage.setActive(onScreen && document.visibilityState === 'visible');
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
      stage.dispose();
      stageRef.current = null;
    };
  }, [mode]);

  // Só mexe na cena quando muda quem está nela, o corpo, a conexão ou o arranjo.
  const sig = figures.map((f) => `${f.id}:${f.body}:${f.away ? 1 : 0}`).join('|');
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.setFigures(figRef.current, fit.cols, fit.open);
    stage.resize();
  }, [sig, fit.cols, fit.open]);

  const keep = (map: Map<string, HTMLDivElement>, id: string) => (el: HTMLDivElement | null) => {
    if (el) map.set(id, el);
    else map.delete(id);
  };

  return (
    <div ref={wrapRef} className={className ?? 'relative w-full'} style={mode === 'lineup' && ready ? { height: LINEUP_H[fit.rows] } : undefined}>
      {!ready && placeholder}
      {/* O canvas é do motor (pode vir guardado da tela anterior); entra aqui dentro. */}
      <div ref={hostRef} aria-hidden className={cn('absolute inset-0', !ready && 'invisible')} />
      {mode === 'lineup' && ready && (
        // Etiquetas em HTML (nome, coroa, remover): a posição vem da cena a cada quadro.
        <div className="pointer-events-none absolute inset-0">
          {figures.map((f) => (
            <div key={f.id}>
              {renderHead && (
                // z-10: coroa e "Remover" ficam acima dos nomes (com duas fileiras, o nome de trás encosta na cabeça da frente).
                <div ref={keep(headRefs.current, f.id)} className="absolute left-0 top-0 z-10 will-change-transform" style={{ visibility: 'hidden' }}>
                  {renderHead(f.id)}
                </div>
              )}
              {renderTag && (
                <div
                  ref={keep(footRefs.current, f.id)}
                  className="group/tag pointer-events-auto absolute left-0 top-0 flex flex-col items-center will-change-transform"
                  style={{ visibility: 'hidden', maxWidth: 120 }}
                >
                  {renderTag(f.id)}
                </div>
              )}
            </div>
          ))}
          {Array.from({ length: fit.open }, (_, i) => (
            <div
              key={`vaga-${i}`}
              ref={keep(footRefs.current, `vaga-${i}`)}
              className="group absolute left-0 top-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[13px] font-semibold text-fg-subtle opacity-60 will-change-transform"
              style={{ visibility: 'hidden' }}
            >
              {/* Sem espaço (celular, fila cheia), fica só "Vaga". */}
              <span className="group-data-[tight=true]:hidden">Vaga aberta</span>
              <span className="hidden group-data-[tight=true]:inline">Vaga</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
