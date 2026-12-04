import { useEffect, useState, type ReactNode } from 'react';
import { Check, Lock, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  CATALOG_STATS,
  CHAMPION_POOL_SIZE,
  GAME_MODE_LABELS,
  LIMITS,
  TURN_SECONDS,
  maxSpiesFor,
  type GameSettings,
  type LocationCategory,
  type SettingsPatch,
} from '@kaizze/shared';
import { CATEGORIES, LOCATIONS } from '@kaizze/shared';
import { Panel, Segmented, Stepper, Switch } from '@/components/ui/primitives';
import { toast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { request } from '@/lib/socket';
import { cn } from '@/lib/cn';

type CategoryInfo = LocationCategory & { count: number };

/** Categorias do servidor (podem vir do banco); cai para o catálogo embutido se offline. */
function useCategories(): CategoryInfo[] {
  const fallback = CATEGORIES.map((c) => ({ ...c, count: LOCATIONS.filter((l) => l.categoryId === c.id).length }));
  const [list, setList] = useState<CategoryInfo[]>(fallback);
  useEffect(() => {
    api.categories().then(setList).catch(() => undefined);
  }, []);
  return list;
}

export function SettingsPanel({ settings, editable, playerCount }: { settings: GameSettings; editable: boolean; playerCount: number }) {
  const categories = useCategories();

  const update = async (patch: SettingsPatch) => {
    try {
      await request('room:settings', patch);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Configuração inválida.');
    }
  };

  const toggleCategory = (id: string) => {
    const set = new Set(settings.categories);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    void update({ categories: [...set] });
  };

  const selectedLocations =
    categories.filter((c) => settings.categories.includes(c.id)).reduce((sum, c) => sum + c.count, 0) + settings.customLocations.length;
  const spyMax = maxSpiesFor(settings.maxPlayers);

  return (
    <Panel className="p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="label-file">Configurações</div>
          <h2 className="mt-1.5 text-[17px] font-bold tracking-[-0.01em]">Regras da partida</h2>
        </div>
        {!editable && (
          <span className="inline-flex items-center gap-1.5 text-xs text-fg-subtle">
            <Lock className="size-3" /> Só o anfitrião altera
          </span>
        )}
      </div>

      <div className="mt-5 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        <Row label="Jogadores" hint="Limite da sala">
          <Stepper
            label="jogadores"
            value={settings.maxPlayers}
            min={Math.max(LIMITS.players.min, playerCount)}
            max={LIMITS.players.max}
            disabled={!editable}
            onChange={(v) => update({ maxPlayers: v, spyCount: Math.min(settings.spyCount, maxSpiesFor(v)) })}
          />
        </Row>
        <Row label="Espiões" hint={`Até ${spyMax} com ${settings.maxPlayers} jogadores`}>
          <Stepper label="espiões" value={settings.spyCount} min={1} max={spyMax} disabled={!editable} onChange={(v) => update({ spyCount: v })} />
        </Row>
        <Row label="Duração" hint="Cronômetro da investigação">
          <Stepper
            label="duração"
            value={settings.roundMinutes}
            min={LIMITS.roundMinutes.min}
            max={LIMITS.roundMinutes.max}
            suffix=" min"
            disabled={!editable}
            onChange={(v) => update({ roundMinutes: v })}
          />
        </Row>
        <Row label="Tempo de votação" hint="Por rodada de votos">
          <Stepper
            label="tempo de votação"
            value={settings.voteSeconds}
            min={LIMITS.voteSeconds.min}
            max={LIMITS.voteSeconds.max}
            suffix=" s"
            step={5}
            disabled={!editable}
            onChange={(v) => update({ voteSeconds: v })}
          />
        </Row>
        {settings.mode === 'champions' ? (
          <Row label="Campeões na lista" hint={`Sorteados de novo a cada partida entre os ${CATALOG_STATS.champions}`}>
            <span data-testid="champion-pool-size" className="font-code text-sm text-fg">
              {CHAMPION_POOL_SIZE}
            </span>
          </Row>
        ) : (
          <Row label="Locais na lista" hint="Menos locais = espião mais forte">
            <Stepper
              label="locais na lista"
              value={settings.poolSize}
              min={LIMITS.poolSize.min}
              max={LIMITS.poolSize.max}
              step={2}
              disabled={!editable}
              onChange={(v) => update({ poolSize: v })}
            />
          </Row>
        )}
        <Row label="Última chance do espião" hint="Acusado, ele ainda pode acertar o local">
          <Switch label="Última chance do espião" checked={settings.spyLastChance} disabled={!editable} onChange={(v) => update({ spyLastChance: v })} />
        </Row>
        <div className="py-4">
          <div className="mb-2.5 flex items-baseline justify-between">
            <span className="text-sm">Tempo por vez</span>
            <span className="text-xs text-fg-subtle">Depois disso a vez passa sozinha</span>
          </div>
          <Segmented
            className="w-full"
            value={String(settings.turnSeconds)}
            disabled={!editable}
            onChange={(v) => update({ turnSeconds: Number(v) })}
            options={TURN_SECONDS.map((s) => ({ value: String(s), label: s === 0 ? 'Livre' : `${s}s` }))}
          />
        </div>
        <Row label="Sala pública" hint="Aparece na lista de salas abertas">
          <Switch label="Sala pública" checked={settings.isPublic} disabled={!editable} onChange={(v) => update({ isPublic: v })} />
        </Row>
        <Row label="Sorteio equilibrado" hint="Espião e local variam mais de uma partida para outra">
          <Switch label="Sorteio equilibrado" checked={settings.fairDraw} disabled={!editable} onChange={(v) => update({ fairDraw: v })} />
        </Row>
        <Row label="Modo texto" hint="Perguntas e respostas digitadas, sem voz">
          <Switch label="Modo texto" checked={settings.textMode} disabled={!editable} onChange={(v) => update({ textMode: v })} />
        </Row>
        <Row label="Votação antecipada" hint="Uma convocação por jogador">
          <Switch label="Votação antecipada" checked={settings.allowEarlyVote} disabled={!editable} onChange={(v) => update({ allowEarlyVote: v })} />
        </Row>
        <div className="py-4">
          <div className="mb-2.5 flex items-baseline justify-between">
            <span className="text-sm">Modo de jogo</span>
            <span className="text-xs text-fg-subtle">{GAME_MODE_LABELS[settings.mode].description}</span>
          </div>
          <Segmented
            className="w-full"
            value={settings.mode}
            disabled={!editable}
            onChange={(v) => update({ mode: v })}
            options={[
              { value: 'classic', label: GAME_MODE_LABELS.classic.name },
              { value: 'no_roles', label: GAME_MODE_LABELS.no_roles.name },
              { value: 'champions', label: GAME_MODE_LABELS.champions.name },
            ]}
          />
          {(settings.mode === 'champions' || settings.categories.includes('lol')) && (
            <p className="mt-2 text-[11.5px] leading-snug text-fg-subtle">
              Conteúdo de fã de League of Legends: só nomes, não afiliado nem endossado pela Riot Games.
            </p>
          )}
        </div>
        <div className="py-4">
          <div className="mb-2.5 text-sm">Em caso de empate</div>
          <Segmented
            className="w-full"
            value={settings.tieRule}
            disabled={!editable}
            onChange={(v) => update({ tieRule: v })}
            options={[
              { value: 'revote', label: 'Nova votação' },
              { value: 'spy_wins', label: 'Favorece o espião' },
            ]}
          />
        </div>
      </div>

      <div className="pt-5">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-sm">Categorias</span>
          <span className="font-code text-[12.5px] tabular-nums text-fg-subtle">{selectedLocations} locais</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => {
            const on = settings.categories.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                disabled={!editable}
                onClick={() => toggleCategory(c.id)}
                aria-pressed={on}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12.5px] transition-colors',
                  on ? 'border-paper/35 bg-paper/[0.08] text-fg' : 'border-[var(--line)] text-fg-subtle hover:text-fg-muted',
                  editable ? 'cursor-pointer' : 'cursor-default',
                )}
              >
                {on && <Check className="size-3 text-fg" />}
                {c.name}
                <span className="font-code text-[12.5px] text-fg-muted">{c.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <CustomLocations settings={settings} editable={editable} onChange={(customLocations) => update({ customLocations })} />
    </Panel>
  );
}

/** Locais criados pelo anfitrião: piadas internas do grupo viram locais da partida. */
function CustomLocations({
  settings,
  editable,
  onChange,
}: {
  settings: GameSettings;
  editable: boolean;
  onChange: (list: string[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const list = settings.customLocations;
  const full = list.length >= LIMITS.customLocations.max;
  const add = () => {
    const name = draft.trim().replace(/\s+/g, ' ');
    if (name.length < LIMITS.customLocations.nameMin) return;
    if (list.some((l) => l.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))) {
      toast.error('Esse local já está na lista.');
      return;
    }
    onChange([...list, name]);
    setDraft('');
  };
  if (!editable && list.length === 0) return null;
  return (
    <div className="mt-5 border-t border-[var(--line)] pt-5">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-sm">Locais da sala</span>
        <span className="font-code text-[12.5px] tabular-nums text-fg-subtle">
          {list.length}/{LIMITS.customLocations.max}
        </span>
      </div>
      <p className="mb-3 text-[12px] leading-snug text-fg-subtle">
        Crie locais só de vocês: a casa de alguém, o trabalho, o bar de sempre. Entram junto com as categorias.
      </p>
      {list.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {list.map((name) => (
            <span key={name} className="inline-flex h-8 items-center gap-1 rounded-lg border border-warn/30 bg-warn/[0.07] pl-2.5 pr-1 text-[12.5px]">
              {name}
              {editable && (
                <button
                  type="button"
                  onClick={() => onChange(list.filter((l) => l !== name))}
                  className="grid size-6 place-items-center rounded-md text-fg-subtle hover:bg-paper/10 hover:text-fg"
                  aria-label={`Remover ${name}`}
                >
                  <X className="size-3.5" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
      {editable && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={LIMITS.customLocations.nameMax}
            disabled={full}
            placeholder={full ? 'Limite de locais atingido' : 'Ex.: Casa da vó'}
            aria-label="Novo local da sala"
            className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-ink-950/60 px-3 text-[13.5px] outline-none placeholder:text-fg-subtle focus:border-paper/60 disabled:opacity-50"
          />
          <Button type="submit" size="sm" variant="secondary" icon={<Plus className="size-4" />} disabled={full || draft.trim().length < LIMITS.customLocations.nameMin}>
            Adicionar
          </Button>
        </form>
      )}
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div>
        <div className="text-sm">{label}</div>
        <div className="mt-0.5 text-xs text-fg-subtle">{hint}</div>
      </div>
      {children}
    </div>
  );
}
