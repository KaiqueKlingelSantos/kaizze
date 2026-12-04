/**
 * Mesa da partida: tampo de nogueira com veios, verniz, filete embutido e a
 * marca gravada na madeira — a mesa de reunião de um escritório de agentes.
 * Tudo em CSS e um SVG gerado uma vez (sem imagens externas; a CSP aceita data:).
 */

/** Gerador determinístico: os veios são os mesmos em toda renderização e em todo aparelho. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

function grainSvg(): string {
  const r = seeded(17);
  const W = 400;
  const H = 300;
  const paths: string[] = [];
  // Veios longos, quase horizontais, como tábua de nogueira.
  for (let i = 0; i < 44; i++) {
    const y = 4 + i * 6.8 + (r() - 0.5) * 4;
    const amp = 1.5 + r() * 5;
    const ph = r() * W;
    let d = `M-10 ${y.toFixed(1)}`;
    for (let x = -10; x <= W + 10; x += 50) {
      const cy = y + Math.sin((x + ph) / 63) * amp;
      d += ` S${(x + 25).toFixed(0)} ${(cy + (r() - 0.5) * 3).toFixed(1)} ${(x + 50).toFixed(0)} ${cy.toFixed(1)}`;
    }
    const dark = r() > 0.28;
    paths.push(
      `<path d='${d}' fill='none' stroke='${dark ? '#2a1508' : '#d39a69'}' stroke-opacity='${(dark ? 0.08 + r() * 0.13 : 0.05 + r() * 0.06).toFixed(2)}' stroke-width='${(dark ? 0.35 + r() * 0.7 : 1.2 + r() * 1.8).toFixed(2)}'/>`,
    );
  }
  // Figura "catedral" do miolo da árvore, à esquerda do centro.
  for (let k = 0; k < 7; k++) {
    const w = 40 + k * 22;
    const h = 26 + k * 14;
    const cx = 150;
    const by = 205 - k * 3;
    paths.push(
      `<path d='M${cx - w / 2} ${by} C${cx - w / 2.6} ${by - h} ${cx + w / 2.6} ${by - h} ${cx + w / 2} ${by}' fill='none' stroke='#2a1508' stroke-opacity='${(0.13 - k * 0.012).toFixed(3)}' stroke-width='${(0.9 - k * 0.06).toFixed(2)}'/>`,
    );
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' preserveAspectRatio='none'>${paths.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const WOOD_GRAIN = grainSvg();

const ELLIPSE = 'rounded-[50%/42%]';

export function WoodTable({ className }: { className?: string }) {
  return (
    <div aria-hidden data-wood-table className={className} style={{ containerType: 'inline-size' }}>
      {/* Espessura do tampo: a borda da frente, mais escura embaixo */}
      <div
        className={`absolute inset-x-0 top-[2.4cqw] bottom-[-2.4cqw] ${ELLIPSE} shadow-[0_26px_44px_rgb(0_0_0/0.55)]`}
        style={{ background: 'linear-gradient(180deg, #5a3822 0%, #3e2515 55%, #24140a 100%)' }}
      />
      {/* Tampo */}
      <div
        className={`absolute inset-0 overflow-hidden ${ELLIPSE}`}
        style={{
          background:
            'radial-gradient(130% 100% at 32% 18%, #9a6443 0%, #7a4c31 40%, #5e3a23 74%, #4a2d1a 100%)',
          boxShadow: 'inset 0 2px 0 rgb(255 222 186 / 0.3), inset 0 -3px 0 rgb(0 0 0 / 0.28)',
        }}
      >
        {/* Veios */}
        <div className="absolute inset-0" style={{ backgroundImage: WOOD_GRAIN, backgroundSize: '100% 100%' }} />
        {/* Filete embutido de madeira clara, a um dedo da borda */}
        <div
          className={`absolute inset-[5.5%] ${ELLIPSE}`}
          style={{ boxShadow: '0 0 0 1px rgb(255 214 170 / 0.2), inset 0 0 0 1.5px rgb(28 14 6 / 0.45)' }}
        />
        {/* Marca gravada a laser, entre os lugares de cima */}
        <div className="absolute inset-x-0 top-[13%] flex justify-center">
          <span
            className="font-display font-extrabold leading-none tracking-[0.32em]"
            style={{ fontSize: '3.4cqw', color: 'rgb(30 15 6 / 0.42)', textShadow: '0 1px 0 rgb(255 214 170 / 0.16)' }}
          >
            KAIZZE
          </span>
        </div>
        {/* Verniz: reflexo da sala no alto e plano de sombra embaixo */}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(162deg, rgb(255 236 214 / 0.17), transparent 34%)' }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(115deg, transparent 58%, rgb(34 18 8 / 0.3) 58%)' }} />
      </div>
    </div>
  );
}
