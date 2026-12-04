import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

/**
 * O espião 3D do KAIZZE (boneco renderizado uma vez em 7 ângulos de cabeça).
 * Fica atrás da carta do caso e vira a cabeça para o ponteiro; no papel de
 * espião, sai de trás da carta. Decorativo: sem foco, sem clique.
 */
export const SPY_FRAMES = [0, 1, 2, 3, 4, 5, 6].map((i) => `/espiao/espiao-v1-${i}.webp`);

/** Qual dos 7 ângulos usar: 3 é de frente; 0 olha para a esquerda, 6 para a direita. */
export function lookFrame(pointerX: number, centerX: number, viewportW: number): number {
  const reach = Math.max(260, viewportW * 0.35);
  const i = Math.round(3 + ((pointerX - centerX) / reach) * 3);
  return Math.max(0, Math.min(6, i));
}

/**
 * Quanto do boneco fica abaixo da borda de cima da carta (fração da altura dele).
 * Proporcional, para espiar igual em qualquer tamanho de tela: o investigador vê
 * chapéu e óculos; no papel de espião ele sobe até os ombros.
 */
export const SPY_OFFSET = { investigator: 0.58, spy: 0.4 } as const;

export function SpyPeek({ role, className }: { role: 'investigator' | 'spy'; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(3);

  useEffect(() => {
    let raf = 0;
    let x = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setFrame(lookFrame(x, r.left + r.width / 2, window.innerWidth));
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const out = role === 'spy';
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-out={String(out)}
      className={cn(
        'pointer-events-none aspect-[420/600] select-none transition-transform duration-[550ms] ease-[cubic-bezier(.34,1.4,.64,1)] motion-reduce:transition-none',
        className,
      )}
      style={{ transform: `translateY(${SPY_OFFSET[role] * 100}%)` }}
    >
      {SPY_FRAMES.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          width={420}
          height={600}
          decoding="async"
          draggable={false}
          className={cn('absolute inset-0 h-full w-full', i === frame ? 'opacity-100' : 'opacity-0')}
        />
      ))}
    </div>
  );
}
