import { useEffect, useState, type ReactNode } from 'react';
import { Check, Lock } from 'lucide-react';
import {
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

  const selectedLocations = categories
    .filter((c) => settings.categories.includes(c.id))
    .reduce((sum, c) => sum + c.count, 0);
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
            ]}
          />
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
          <span className="font-mono text-[11px] tabular-nums text-fg-subtle">{selectedLocations} locais</span>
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
                  on ? 'border-signal/35 bg-signal/[0.08] text-fg' : 'border-[var(--line)] text-fg-subtle hover:text-fg-muted',
                  editable ? 'cursor-pointer' : 'cursor-default',
                )}
              >
                {on && <Check className="size-3 text-signal" />}
                {c.name}
                <span className="font-mono text-[10.5px] text-fg-subtle">{c.count}</span>
              </button>
            );
          })}
        </div>
      </div>
    </Panel>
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
