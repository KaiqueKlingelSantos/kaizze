import { Check, Lock } from 'lucide-react';
import {
  FRAMES,
  FRAME_RULES,
  STICKERS,
  STICKER_RULES,
  TITLES,
  TITLE_RULES,
  isUnlocked,
  metricValue,
  requirementText,
  sanitizeCosmetics,
  type AvatarId,
  type Cosmetics,
  type Progress,
  type UnlockRule,
} from '@kaizze/shared';
import { Character, StickerBadge } from '@/components/game/Character';
import { Avatar } from '@/components/brand/Avatar';
import { Panel } from '@/components/ui/primitives';
import { FRAME_STYLE, STICKER_STYLE, setCosmeticsChoice, titleLabel, useCosmeticsChoice } from '@/lib/cosmetics';
import { sfx } from '@/lib/sfx';
import { cn } from '@/lib/cn';

interface Props {
  /** Números do perfil; nulo sem perfil (só os itens padrão ficam liberados). */
  progress: Progress | null;
  avatar: AvatarId;
  nickname: string;
}

/** Escolha de moldura, adesivo e título, com o caminho para desbloquear cada um. */
export function CosmeticsPanel({ progress, avatar, nickname }: Props) {
  const choice = useCosmeticsChoice();
  const effective = sanitizeCosmetics(choice, progress);
  const unlocked = [
    ...FRAMES.map((f) => FRAME_RULES[f]),
    ...STICKERS.map((s) => STICKER_RULES[s]),
    ...TITLES.map((t) => TITLE_RULES[t]),
  ].filter((r) => r.metric && isUnlocked(r, progress)).length;
  const total = FRAMES.length + STICKERS.length + TITLES.length - 3;

  const select = (patch: Partial<Cosmetics>) => {
    sfx.select();
    setCosmeticsChoice(patch);
  };

  return (
    <Panel className="p-5 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">Personalização</h2>
          <p className="mt-1 text-[13.5px] text-fg-muted">Desbloqueie jogando. Os outros só veem o que você já conquistou.</p>
        </div>
        <span className="rounded-full bg-white/[0.06] px-3 py-1 text-[12.5px] font-semibold tabular-nums text-fg-muted">
          {unlocked}/{total} desbloqueados
        </span>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Prévia ao vivo */}
        <div className="flex flex-col items-center justify-center rounded-[18px] bg-[radial-gradient(circle_at_50%_35%,rgb(255_233_168/0.14),transparent_65%)] py-6 lg:sticky lg:top-24 lg:col-span-4 lg:self-start lg:py-10">
          <Character avatar={avatar} size={116} cosmetics={effective} label={nickname} />
          {titleLabel(effective.title) && (
            <span className="mt-2 rounded-full bg-warn/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-warn">
              {titleLabel(effective.title)}
            </span>
          )}
        </div>

        <div className="space-y-6 lg:col-span-8">
          <Group title="Moldura">
            {FRAMES.map((id) => (
              <Option
                key={id}
                rule={FRAME_RULES[id]}
                progress={progress}
                selected={effective.frame === id}
                onSelect={() => select({ frame: id })}
                art={
                  <span
                    className="grid place-items-center rounded-[14px]"
                    style={id === 'nenhuma' ? undefined : { padding: 3, background: FRAME_STYLE[id].background, boxShadow: FRAME_STYLE[id].glow }}
                  >
                    <Avatar id={avatar} size={38} />
                  </span>
                }
              />
            ))}
          </Group>
          <Group title="Adesivo">
            {STICKERS.map((id) => (
              <Option
                key={id}
                rule={STICKER_RULES[id]}
                progress={progress}
                selected={effective.sticker === id}
                onSelect={() => select({ sticker: id })}
                art={
                  <span className="relative inline-grid">
                    <Avatar id={avatar} size={38} />
                    {id !== 'nenhum' && <StickerBadge sticker={STICKER_STYLE[id]} size={44} />}
                  </span>
                }
              />
            ))}
          </Group>
          <Group title="Título">
            {TITLES.map((id) => (
              <Option
                key={id}
                rule={TITLE_RULES[id]}
                progress={progress}
                selected={effective.title === id}
                onSelect={() => select({ title: id })}
              />
            ))}
          </Group>
        </div>
      </div>
    </Panel>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="label-file mb-2.5">{title}</div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{children}</div>
    </section>
  );
}

function Option({
  rule,
  progress,
  selected,
  onSelect,
  art,
}: {
  rule: UnlockRule;
  progress: Progress | null;
  selected: boolean;
  onSelect: () => void;
  art?: React.ReactNode;
}) {
  const open = isUnlocked(rule, progress);
  const value = rule.metric && progress ? Math.min(metricValue(progress, rule.metric), rule.goal ?? 0) : 0;
  return (
    <button
      type="button"
      disabled={!open}
      aria-pressed={selected}
      onClick={onSelect}
      title={open ? rule.label : requirementText(rule)}
      className={cn(
        'relative flex min-h-[64px] flex-col items-start gap-2 rounded-2xl p-2.5 pr-3 text-left transition-[background-color,box-shadow,transform] duration-150 sm:flex-row sm:items-center sm:gap-3',
        selected
          ? 'bg-signal/12 ring-2 ring-signal'
          : open
            ? 'bg-ink-800/80 ring-1 ring-white/[0.07] hover:-translate-y-px hover:ring-white/20'
            : 'cursor-not-allowed bg-ink-900/60 ring-1 ring-white/[0.04]',
      )}
    >
      {art && <span className={cn('shrink-0', !open && 'opacity-45 grayscale')}>{art}</span>}
      <span className="w-full min-w-0 flex-1">
        <span className={cn('block pr-5 text-[13.5px] font-semibold leading-tight sm:truncate sm:pr-0', open ? 'text-fg' : 'text-fg-muted')}>{rule.label}</span>
        {!open && (
          <>
            <span className="mt-0.5 block text-[11.5px] leading-tight text-fg-subtle">{requirementText(rule)}</span>
            {rule.goal && rule.goal > 1 && (
              <span className="mt-1.5 flex items-center gap-2">
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full rounded-full bg-warn/80" style={{ width: `${(value / rule.goal) * 100}%` }} />
                </span>
                <span className="text-[10.5px] tabular-nums text-fg-subtle">
                  {value}/{rule.goal}
                </span>
              </span>
            )}
          </>
        )}
      </span>
      {selected && (
        <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-brand text-on-brand">
          <Check className="size-3" strokeWidth={3} />
        </span>
      )}
      {!open && <Lock className="absolute right-2.5 top-2.5 size-3.5 text-fg-subtle" />}
    </button>
  );
}
