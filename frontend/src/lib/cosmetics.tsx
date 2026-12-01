import { useSyncExternalStore } from 'react';
import { BadgeCheck, Crown, Search, Star, VenetianMask, Zap, type LucideIcon } from 'lucide-react';
import {
  DEFAULT_COSMETICS,
  FRAMES,
  STICKERS,
  TITLES,
  TITLE_RULES,
  type Cosmetics,
  type FrameId,
  type StickerId,
  type TitleId,
} from '@kaizze/shared';

/** Aparência de cada moldura: aro em degradê e, nas raras, um brilho. */
export const FRAME_STYLE: Record<Exclude<FrameId, 'nenhuma'>, { background: string; glow?: string }> = {
  bronze: { background: 'linear-gradient(140deg, #f3b98a, #a65a2e 48%, #e7a46e)' },
  prata: { background: 'linear-gradient(140deg, #f6f8fc, #8f9bb0 48%, #e3e8f0)' },
  ouro: { background: 'linear-gradient(140deg, #fff0a8, #c8921a 48%, #ffd65a)', glow: '0 0 16px rgb(255 205 80 / 0.45)' },
  neon: { background: 'linear-gradient(140deg, #3cf4ff, #4f7dff 50%, #ff4fd8)', glow: '0 0 18px rgb(60 244 255 / 0.45)' },
  sombra: { background: 'linear-gradient(140deg, #c4b1ff, #34246f 50%, #9b7bff)', glow: '0 0 18px rgb(155 123 255 / 0.55)' },
};

/** Adesivo no canto do retrato: ícone branco sobre um selo colorido. */
export const STICKER_STYLE: Record<Exclude<StickerId, 'nenhum'>, { icon: LucideIcon; color: string; step: string }> = {
  lupa: { icon: Search, color: '#4f7dff', step: '#2f56d6' },
  distintivo: { icon: BadgeCheck, color: '#d49b22', step: '#946a10' },
  mascara: { icon: VenetianMask, color: '#9b7bff', step: '#6f4fe0' },
  estrela: { icon: Star, color: '#f0a92e', step: '#b27612' },
  raio: { icon: Zap, color: '#ef6b3a', step: '#b04a24' },
  coroa: { icon: Crown, color: '#e0b028', step: '#9c7a10' },
};

export const titleLabel = (id: TitleId | undefined) => (id && id !== 'nenhum' ? TITLE_RULES[id].label : null);

// ───────────── Escolha salva neste aparelho (enviada ao entrar na sala) ─────────────

const KEY = 'kaizze.cosmetics';
const listeners = new Set<() => void>();
let choice: Cosmetics | null = null;

function load(): Cosmetics {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Cosmetics> | null;
    if (raw && typeof raw === 'object') {
      return {
        frame: (FRAMES as readonly string[]).includes(raw.frame as string) ? (raw.frame as FrameId) : DEFAULT_COSMETICS.frame,
        sticker: (STICKERS as readonly string[]).includes(raw.sticker as string) ? (raw.sticker as StickerId) : DEFAULT_COSMETICS.sticker,
        title: (TITLES as readonly string[]).includes(raw.title as string) ? (raw.title as TitleId) : DEFAULT_COSMETICS.title,
      };
    }
  } catch {
    /* armazenamento indisponível */
  }
  return { ...DEFAULT_COSMETICS };
}

export function getCosmeticsChoice(): Cosmetics {
  choice ??= load();
  return choice;
}

export function setCosmeticsChoice(patch: Partial<Cosmetics>) {
  choice = { ...getCosmeticsChoice(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(choice));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useCosmeticsChoice(): Cosmetics {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getCosmeticsChoice,
  );
}
