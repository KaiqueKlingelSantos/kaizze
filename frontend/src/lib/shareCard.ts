import { createElement } from 'react';
import type { AvatarId, MatchResult } from '@kaizze/shared';
import { Avatar } from '@/components/brand/Avatar';
import { locationArt } from '@/lib/locationArt';
import { formatDuration } from '@/lib/cn';

/*
 * Card do resultado (1080×1350, formato retrato que funciona no WhatsApp e
 * no Instagram), desenhado no navegador com as mesmas fontes, cores e arte
 * do jogo. Nada é enviado a servidores: a imagem nasce e fica no aparelho.
 */

export interface ShareCardInput {
  result: MatchResult;
  /** Participantes da partida, na ordem de jogo. */
  players: { id: string; nickname: string; avatar: AvatarId | 'agente' }[];
  /** Frase do motivo do resultado (ex.: "A votação desmascarou o espião."). */
  reason: string;
  /** Endereço exibido no rodapé (ex.: kaizze.vercel.app). */
  host: string;
}

const W = 1080;
const H = 1350;
const INK = '#0a0e1d';
const FG = '#e8eaf0';
const MUTED = '#a3abc4';
const SUBTLE = '#6c7699';
const SIGNAL = '#4f7dff';
const VIOLET = '#9b7bff';
const DANGER = '#ff5d6c';
const DISPLAY = '"Rubik Variable", "Geist Variable", system-ui, sans-serif';
const SANS = '"Geist Variable", system-ui, sans-serif';

type Ctx = CanvasRenderingContext2D;

function rgba(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function svgUrl(markup: string) {
  const svg = markup.includes('xmlns=') ? markup : markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

/** Quebra o texto em linhas que cabem na largura. */
function wrap(ctx: Ctx, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Diminui a fonte até o texto caber na largura (para nomes longos de locais). */
function fitFont(ctx: Ctx, text: string, weight: number, max: number, min: number, maxWidth: number, family = DISPLAY) {
  let size = max;
  ctx.font = `${weight} ${size}px ${family}`;
  while (size > min && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

function spaced(ctx: Ctx, px: number) {
  if ('letterSpacing' in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${px}px`;
}

export async function renderShareCard(input: ShareCardInput): Promise<HTMLCanvasElement> {
  const { renderToStaticMarkup } = await import('react-dom/server');
  // Garante as fontes (inclusive acentos) antes de desenhar.
  await Promise.all([
    document.fonts.load(`900 100px "Rubik Variable"`, 'Investigadores venceram espião ÁÉÍÓÚÃÕÇ'),
    document.fonts.load(`800 52px "Rubik Variable"`, 'áéíóúãõç'),
    document.fonts.load(`600 26px "Geist Variable"`, 'áéíóúãõç'),
    document.fonts.load(`500 30px "Geist Variable"`, 'áéíóúãõç'),
  ]).catch(() => undefined);

  const { result, players, reason, host } = input;
  const investigatorsWon = result.winner === 'investigators';
  const accent = investigatorsWon ? SIGNAL : VIOLET;
  const art = locationArt(result.location.id, result.location.category);
  const byId = new Map(players.map((p) => [p.id, p]));
  const spies = result.spyIds.map((id) => byId.get(id) ?? { id, nickname: 'Jogador que saiu', avatar: 'agente' as const });

  // Imagens: personagens, ícone do local e padrão da categoria.
  const avatarImg = (id: AvatarId | 'agente', size: number) => loadImage(svgUrl(renderToStaticMarkup(createElement(Avatar, { id, size }))));
  const iconImg = (size: number, stroke: number, color = '#fff') =>
    loadImage(svgUrl(renderToStaticMarkup(createElement(art.icon, { size, strokeWidth: stroke, color }))));
  const patternSrc = art.palette.pattern.slice(5, -2);
  const [mark, spyImgs, crowdImgs, iconSmall, iconGhost, patternImg] = await Promise.all([
    avatarImg('agente', 128),
    Promise.all(spies.map((s) => avatarImg(s.avatar, 560))),
    Promise.all(players.slice(0, 10).map((p) => avatarImg(p.avatar, 152))),
    iconImg(128, 2.25),
    iconImg(320, 1.4),
    loadImage(patternSrc),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.textBaseline = 'alphabetic';

  // ── Fundo: noite, brilho na cor do vencedor, grade de pontos e holofote ──
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 330, 30, W / 2, 330, 780);
  glow.addColorStop(0, rgba(accent, 0.4));
  glow.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let y = 30; y < H; y += 36) {
    for (let x = 30; x < W; x += 36) {
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const beam = ctx.createLinearGradient(0, 0, 0, 560);
  beam.addColorStop(0, 'rgba(255,233,168,0.20)');
  beam.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 70, 0);
  ctx.lineTo(W / 2 + 70, 0);
  ctx.lineTo(W / 2 + 290, 560);
  ctx.lineTo(W / 2 - 290, 560);
  ctx.closePath();
  ctx.fill();

  // ── Cabeçalho ──
  ctx.drawImage(mark, 72, 58, 64, 64);
  ctx.fillStyle = FG;
  ctx.font = `800 40px ${DISPLAY}`;
  spaced(ctx, 2);
  ctx.textAlign = 'left';
  ctx.fillText('KAIZZE', 152, 104);
  ctx.font = `600 22px ${SANS}`;
  spaced(ctx, 3);
  ctx.fillStyle = SUBTLE;
  ctx.textAlign = 'right';
  ctx.fillText('CASO ENCERRADO', W - 72, 100);
  spaced(ctx, 0);

  // ── Espião(ões) sob o holofote, com carimbo ──
  const n = spies.length;
  const size = n === 1 ? 250 : n === 2 ? 200 : 160;
  const gap = 56;
  const total = n * size + (n - 1) * gap;
  const top = 150;
  spies.forEach((spy, i) => {
    const x = (W - total) / 2 + i * (size + gap);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 20;
    roundRect(ctx, x - 10, top - 10, size + 20, size + 20, size * 0.3);
    ctx.fillStyle = investigatorsWon ? DANGER : VIOLET;
    ctx.fill();
    ctx.restore();
    ctx.drawImage(spyImgs[i]!, x, top, size, size);
    // Nome em plaquinha
    ctx.font = `600 30px ${SANS}`;
    const label = spy.nickname;
    const lw = Math.min(ctx.measureText(label).width, size + 60) + 40;
    const cx = x + size / 2;
    roundRect(ctx, cx - lw / 2, top + size + 24, lw, 46, 23);
    ctx.fillStyle = 'rgba(10,14,29,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = FG;
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, top + size + 57, size + 60);
  });
  ctx.font = `500 24px ${SANS}`;
  ctx.fillStyle = MUTED;
  ctx.textAlign = 'center';
  ctx.fillText(n > 1 ? 'eram os espiões' : 'era o espião', W / 2, top + size + 102);

  const stamp = investigatorsWon ? (n > 1 ? 'CAPTURADOS!' : 'CAPTURADO!') : n > 1 ? 'ESCAPARAM!' : 'ESCAPOU!';
  const stampColor = investigatorsWon ? DANGER : VIOLET;
  ctx.save();
  ctx.translate(W / 2 + total / 2 - 30, top + size * 0.8);
  ctx.rotate((-8 * Math.PI) / 180);
  ctx.font = `900 54px ${DISPLAY}`;
  spaced(ctx, 2);
  const sw = ctx.measureText(stamp).width + 48;
  roundRect(ctx, -sw / 2, -46, sw, 78, 16);
  ctx.fillStyle = 'rgba(10,14,29,0.88)';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = stampColor;
  ctx.stroke();
  ctx.fillStyle = stampColor;
  ctx.textAlign = 'center';
  ctx.fillText(stamp, 0, 13);
  spaced(ctx, 0);
  ctx.restore();

  // ── Veredito ──
  const verdict = investigatorsWon ? ['Investigadores', 'venceram!'] : n > 1 ? ['Os espiões', 'venceram!'] : ['O espião', 'venceu!'];
  let y = top + size + 206;
  ctx.textAlign = 'center';
  ctx.font = `900 104px ${DISPLAY}`;
  ctx.fillStyle = FG;
  ctx.fillText(verdict[0]!, W / 2, y, W - 120);
  y += 100;
  ctx.fillStyle = accent;
  ctx.fillText(verdict[1]!, W / 2, y, W - 120);
  y += 58;
  ctx.font = `500 32px ${SANS}`;
  ctx.fillStyle = MUTED;
  for (const line of wrap(ctx, reason, 880)) {
    ctx.fillText(line, W / 2, y);
    y += 42;
  }

  // ── Cartão do local (paleta, padrão e ícone da categoria) ──
  const cardX = 72;
  const cardW = W - 144;
  const cardH = 190;
  const cardY = Math.min(y - 2, H - 410);
  const pal = art.palette;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, cardX, cardY, cardW, cardH, 40);
  const cardFill = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  cardFill.addColorStop(0, pal.deep);
  cardFill.addColorStop(0.55, pal.base);
  cardFill.addColorStop(1, pal.light);
  ctx.fillStyle = cardFill;
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, cardX, cardY, cardW, cardH, 40);
  ctx.clip();
  const pattern = ctx.createPattern(patternImg, 'repeat');
  if (pattern) {
    pattern.setTransform(new DOMMatrix().scale(2.2));
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = pattern;
    ctx.fillRect(cardX, cardY, cardW, cardH);
  }
  ctx.globalAlpha = 0.14;
  ctx.translate(cardX + cardW - 150, cardY + 110);
  ctx.rotate((-12 * Math.PI) / 180);
  ctx.drawImage(iconGhost, -160, -160, 320, 320);
  ctx.restore();
  // Medalhão
  const mx = cardX + 112;
  const my = cardY + cardH / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(mx, my + 6, 66, 0, Math.PI * 2);
  ctx.fillStyle = pal.step;
  ctx.fill();
  const med = ctx.createRadialGradient(mx - 22, my - 26, 6, mx, my, 70);
  med.addColorStop(0, pal.light);
  med.addColorStop(0.6, pal.base);
  med.addColorStop(1, pal.deep);
  ctx.beginPath();
  ctx.arc(mx, my, 66, 0, Math.PI * 2);
  ctx.fillStyle = med;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255,255,255,0.24)';
  ctx.stroke();
  ctx.shadowColor = pal.step;
  ctx.shadowOffsetY = 4;
  ctx.drawImage(iconSmall, mx - 34, my - 34, 68, 68);
  ctx.restore();
  // Textos do local
  const tx = cardX + 212;
  const maxText = cardW - 212 - 40;
  ctx.textAlign = 'left';
  ctx.font = `600 26px ${SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.fillText(result.location.id.startsWith('champ-') ? 'O campeão secreto era' : 'O local secreto era', tx, cardY + 62);
  fitFont(ctx, result.location.name, 800, 54, 34, maxText);
  ctx.fillStyle = '#fff';
  ctx.fillText(result.location.name, tx, cardY + 120, maxText);
  ctx.font = `500 24px ${SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.fillText(result.location.category, tx, cardY + 158, maxText);

  // ── Agentes da partida ──
  const crowd = crowdImgs.length;
  const av = crowd > 7 ? 64 : 76;
  const overlap = 14;
  const rowW = crowd * av - (crowd - 1) * overlap;
  let ax = (W - rowW) / 2;
  const ay = cardY + cardH + 44;
  for (let i = 0; i < crowd; i++) {
    ctx.save();
    roundRect(ctx, ax - 5, ay - 5, av + 10, av + 10, (av + 10) * 0.3);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.drawImage(crowdImgs[i]!, ax, ay, av, av);
    ctx.restore();
    ax += av - overlap;
  }
  ctx.textAlign = 'center';
  ctx.font = `500 26px ${SANS}`;
  ctx.fillStyle = MUTED;
  const facts = [
    `${players.length} agentes`,
    `${result.stats.questions} ${result.stats.questions === 1 ? 'pergunta' : 'perguntas'}`,
    formatDuration(result.stats.durationSec),
  ].join('  ·  ');
  ctx.fillText(facts, W / 2, ay + av + 46);

  // ── Rodapé ──
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, H - 112);
  ctx.lineTo(W - 72, H - 112);
  ctx.stroke();
  ctx.font = `500 26px ${SANS}`;
  const lead = 'Monte sua sala e jogue em ';
  const leadW = ctx.measureText(lead).width;
  ctx.font = `700 28px ${DISPLAY}`;
  const hostW = ctx.measureText(host).width;
  const fx = (W - leadW - hostW) / 2;
  ctx.textAlign = 'left';
  ctx.font = `500 26px ${SANS}`;
  ctx.fillStyle = SUBTLE;
  ctx.fillText(lead, fx, H - 58);
  ctx.font = `700 28px ${DISPLAY}`;
  ctx.fillStyle = FG;
  ctx.fillText(host, fx + leadW, H - 58);

  return canvas;
}
