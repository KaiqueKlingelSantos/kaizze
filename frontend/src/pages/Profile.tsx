import { Backdrop } from '@/components/brand/Backdrops';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DatabaseZap, Loader2, Save, UserPlus } from 'lucide-react';
import { levelInfo, PROFILE_MATCH_MIN, XP, xpFromProgress, type BalanceStats, type MatchHistoryEntry, type MissionView, type ProfileStats } from '@kaizze/shared';
import { AppHeader } from '@/components/layout/AppHeader';
import { Avatar } from '@/components/brand/Avatar';
import { IdentityForm, validateNickname } from '@/components/game/IdentityForm';
import { Button } from '@/components/ui/Button';
import { FileLabel, Panel, Tag } from '@/components/ui/primitives';
import { CosmeticsPanel } from '@/components/game/CosmeticsPanel';
import { AchievementsPanel } from '@/components/game/AchievementsPanel';
import { MissionsPanel } from '@/components/game/MissionsPanel';
import { RecoveryCode, RestoreProfile } from '@/components/game/ProfileRecovery';
import { toast } from '@/components/ui/Toast';
import { Dialog } from '@/components/ui/Dialog';
import { useIdentity } from '@/hooks/useIdentity';
import { api, ApiError } from '@/lib/api';
import { storage } from '@/lib/storage';
import { cn, formatDuration } from '@/lib/cn';

type Status = 'loading' | 'none' | 'ready' | 'disabled' | 'error';

export default function Profile() {
  const identity = useIdentity();
  const [token, setToken] = useState(storage.profileToken.get());
  const [status, setStatus] = useState<Status>('loading');
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [history, setHistory] = useState<MatchHistoryEntry[]>([]);
  const [missions, setMissions] = useState<MissionView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (t: string | null) => {
    if (!t) {
      try {
        const s = await api.stats();
        setStatus(s.persistence ? 'none' : 'disabled');
      } catch {
        setStatus('error');
      }
      return;
    }
    try {
      // Missões são um extra: se falharem, o resto do perfil continua.
      const [s, h, ms] = await Promise.all([api.profile(t), api.history(t), api.missions(t).catch(() => [] as MissionView[])]);
      setStats(s);
      setHistory(h);
      setMissions(ms);
      identity.setNickname(s.nickname);
      identity.setAvatar(s.avatar);
      setStatus('ready');
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        storage.profileToken.set(null);
        setToken(null);
        setStatus('none');
      } else if (e instanceof ApiError && e.code === 'persistence_disabled') setStatus('disabled');
      else setStatus('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void load(token);
  }, [load, token]);

  async function create() {
    const err = validateNickname(identity.nickname);
    setError(err);
    if (err) return;
    setSaving(true);
    try {
      const res = await api.createProfile(identity.nickname.trim(), identity.avatar);
      storage.profileToken.set(res.token);
      identity.persist();
      setToken(res.token);
      toast.success('Perfil criado. Suas próximas partidas serão registradas.');
    } catch (e) {
      if (e instanceof ApiError && e.code === 'persistence_disabled') setStatus('disabled');
      else toast.error(e instanceof Error ? e.message : 'Não foi possível criar o perfil.');
    } finally {
      setSaving(false);
    }
  }

  async function save() {
    if (!token) return;
    const err = validateNickname(identity.nickname);
    setError(err);
    if (err) return;
    setSaving(true);
    try {
      await api.updateProfile(token, { nickname: identity.nickname.trim(), avatar: identity.avatar });
      identity.persist();
      toast.success('Perfil atualizado.');
      void load(token);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-dvh">
      <Backdrop scene="city" veil={0.62} />
      <AppHeader>
        <Link to="/jogar">
          <Button size="sm" variant="secondary">
            Jogar
          </Button>
        </Link>
      </AppHeader>

      <main className="mx-auto max-w-[1080px] px-4 py-10 sm:px-6 sm:py-16">
        <FileLabel index="Perfil">Dossiê do agente</FileLabel>
        <h1 className="mt-4 text-[clamp(30px,4vw,44px)] font-bold leading-[1.05] tracking-[-0.035em]">
          Seu histórico de casos.
        </h1>

        {status === 'loading' && (
          <div className="mt-16 flex items-center gap-3 text-fg-muted">
            <Loader2 className="size-4 animate-spin" /> Carregando…
          </div>
        )}

        {status === 'error' && (
          <Panel className="mt-10 max-w-xl p-6">
            <p className="text-fg-muted">Não foi possível falar com o servidor. Verifique sua conexão e tente novamente.</p>
            <Button className="mt-5" variant="secondary" onClick={() => load(token)}>
              Tentar novamente
            </Button>
          </Panel>
        )}

        {status === 'disabled' && (
          <Panel className="mt-10 max-w-xl p-6">
            <DatabaseZap className="size-5 text-warn" />
            <h2 className="mt-4 text-lg font-bold">Perfis indisponíveis neste servidor</h2>
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">
              O jogo funciona normalmente, mas este servidor não tem banco de dados configurado, então estatísticas e histórico
              não são registrados. Quem hospeda deve definir <code className="font-code text-fg">DATABASE_URL</code> no backend.
            </p>
          </Panel>
        )}

        {status === 'none' && (
          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            <Panel className="p-5 sm:p-7 lg:col-span-7">
              <h2 className="text-lg font-bold">Criar perfil (opcional)</h2>
              <p className="mt-2 text-sm leading-relaxed text-fg-muted">
                Sem senha e sem e-mail: o perfil fica vinculado a este navegador. A partir daí, cada partida conta para suas
                estatísticas.
              </p>
              <div className="mt-6">
                <IdentityForm
                  nickname={identity.nickname}
                  avatar={identity.avatar}
                  onNickname={(v) => {
                    identity.setNickname(v);
                    setError(null);
                  }}
                  onAvatar={identity.setAvatar}
                  error={error}
                />
              </div>
              <Button className="mt-7" variant="primary" size="lg" loading={saving} icon={<UserPlus className="size-4" />} onClick={create}>
                Criar perfil
              </Button>
            </Panel>
            <div className="text-sm leading-relaxed text-fg-muted lg:col-span-5 lg:pt-2">
              <div className="label-file mb-3">O que é registrado</div>
              <ul className="space-y-2.5">
                <li>Partidas jogadas e partidas como espião</li>
                <li>Vitórias como investigador e como espião</li>
                <li>Nível, conquistas e sequência de vitórias</li>
                <li>Taxa de vitória</li>
                <li>Histórico das últimas 20 partidas</li>
                <li>Conquistas: molduras, adesivos e títulos para usar nas salas</li>
              </ul>
              <p className="mt-6 text-xs text-fg-subtle">
                Login com conta será adicionado em uma versão futura; seu histórico poderá ser vinculado a ela.
              </p>
              <RestoreProfile
                onRestored={(t) => {
                  storage.profileToken.set(t);
                  setToken(t);
                  setStatus('loading');
                }}
              />
            </div>
          </div>
        )}

        {status === 'ready' && stats && (
          <div className="mt-10 space-y-6">
            <LevelPanel stats={stats} />
            <MissionsPanel missions={missions} />
            <BalancePanel />
            <div className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-5">
              <BigStat label="Partidas" value={stats.gamesPlayed} />
              <BigStat label="Taxa de vitória" value={`${stats.winRate}%`} accent />
              <BigStat label="Vitórias · investigador" value={stats.winsInvestigator} />
              <BigStat label="Vitórias · espião" value={stats.winsSpy} />
              <BigStat label="Partidas como espião" value={stats.gamesAsSpy} />
            </div>

            <AchievementsPanel stats={stats} />

            <CosmeticsPanel progress={stats} avatar={identity.avatar} nickname={stats.nickname} />

            <div className="grid gap-6 lg:grid-cols-12">
              <Panel className="p-5 sm:p-6 lg:col-span-8">
                <div className="label-file">Últimas partidas</div>
                {history.length === 0 ? (
                  <p className="mt-6 text-sm text-fg-subtle">Nenhuma partida registrada ainda. Jogue uma para começar o histórico.</p>
                ) : (
                  <div className="scrollbar-thin mt-4 overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left text-[13.5px]">
                      <thead>
                        <tr className="text-fg-subtle">
                          {['Data', 'Local', 'Papel', 'Resultado', 'Duração'].map((h) => (
                            <th key={h} className="border-b border-[var(--line)] py-2.5 pr-4 text-[12.5px] font-semibold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((m) => (
                          <tr key={m.id} className="border-b border-[var(--line)] last:border-0">
                            <td className="py-3 pr-4 font-code text-[12px] text-fg-muted">
                              {new Date(m.endedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                            </td>
                            <td className="py-3 pr-4">{m.locationName}</td>
                            <td className="py-3 pr-4">
                              <Tag tone={m.wasSpy ? 'spy' : 'signal'}>{m.wasSpy ? 'Espião' : 'Investigador'}</Tag>
                            </td>
                            <td className="py-3 pr-4">
                              <span className={m.won ? 'text-ok' : 'text-fg-subtle'}>{m.won ? 'Vitória' : 'Derrota'}</span>
                            </td>
                            <td className="py-3 pr-4 font-code text-[12px] text-fg-muted">{formatDuration(m.durationSec)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>

              <Panel className="p-5 sm:p-6 lg:col-span-4">
                <div className="flex items-center gap-3">
                  <Avatar id={identity.avatar} size={44} />
                  <div>
                    <div className="font-medium">{stats.nickname}</div>
                    <div className="text-xs text-fg-subtle">
                      Desde {new Date(stats.createdAt).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                    </div>
                  </div>
                </div>
                <div className="my-6 h-px bg-[var(--line)]" />
                <IdentityForm
                  nickname={identity.nickname}
                  avatar={identity.avatar}
                  onNickname={(v) => {
                    identity.setNickname(v);
                    setError(null);
                  }}
                  onAvatar={identity.setAvatar}
                  error={error}
                />
                <Button className="mt-6 w-full" variant="secondary" loading={saving} icon={<Save className="size-4" />} onClick={save}>
                  Salvar alterações
                </Button>
                {token && (
                  <RecoveryCode
                    token={token}
                    onRotated={(t) => {
                      storage.profileToken.set(t);
                      setToken(t);
                    }}
                  />
                )}
                <DeleteProfile
                  onDeleted={() => {
                    storage.profileToken.set(null);
                    setToken(null);
                    setStats(null);
                    setHistory([]);
                    setStatus('none');
                  }}
                  token={token}
                />
              </Panel>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

/** Equilíbrio do jogo nos últimos 30 dias (todas as partidas do servidor). */
/** Apagar o perfil (direito previsto na LGPD). */
function DeleteProfile({ token, onDeleted }: { token: string | null; onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  if (!token) return null;
  return (
    <>
      <button onClick={() => setOpen(true)} className="mt-4 w-full text-center text-[13px] text-fg-subtle underline hover:text-danger">
        Apagar meu perfil
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Apagar seu perfil?"
        description="Suas estatísticas e o vínculo com o histórico serão apagados para sempre. As partidas antigas ficam anônimas. Você pode continuar jogando sem perfil."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={pending}
              onClick={async () => {
                setPending(true);
                try {
                  await api.deleteProfile(token);
                  toast.success('Perfil apagado.');
                  setOpen(false);
                  onDeleted();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : 'Não foi possível apagar.');
                } finally {
                  setPending(false);
                }
              }}
            >
              Apagar para sempre
            </Button>
          </>
        }
      />
    </>
  );
}

function BalancePanel() {
  const [b, setB] = useState<(BalanceStats & { days: number }) | null>(null);
  useEffect(() => {
    api.balance().then(setB).catch(() => setB(null));
  }, []);
  if (!b || b.matches === 0) return null;
  const inv = Math.round((b.investigatorWins / b.matches) * 100);
  return (
    <Panel className="p-5 sm:p-6">
      <h3 className="text-[17px]">Equilíbrio do jogo · últimos {b.days} dias</h3>
      <p className="mt-1 text-[13px] text-fg-subtle">{b.matches} partidas no servidor · duração média {formatDuration(b.avgDurationSec)}</p>
      <div className="mt-4 flex h-4 overflow-hidden rounded-full">
        <div className="bg-brand-light" style={{ width: `${inv}%` }} />
        <div className="flex-1 bg-spy" />
      </div>
      <div className="mt-2 flex justify-between text-[13px] font-semibold">
        <span className="text-fg">Investigadores {inv}%</span>
        <span className="text-spy">Espiões {100 - inv}%</span>
      </div>
    </Panel>
  );
}

/** Nível e experiência, calculados das estatísticas do perfil (o servidor guarda os números). */
function LevelPanel({ stats }: { stats: ProfileStats }) {
  const xp = xpFromProgress(stats) + (stats.missionXp ?? 0);
  const { level, current, needed } = levelInfo(xp);
  return (
    <Panel className="p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-file">Nível</div>
          <div className="mt-1 font-display text-[40px] font-extrabold leading-none tabular-nums">{level}</div>
        </div>
        <p className="text-[14px] text-fg-muted tabular-nums">
          {current} de {needed} de experiência para o nível {level + 1}
        </p>
      </div>
      <div
        className="mt-4 h-2.5 overflow-hidden rounded-full bg-paper/[0.08]"
        role="progressbar"
        aria-label={`Progresso para o nível ${level + 1}`}
        aria-valuemin={0}
        aria-valuemax={needed}
        aria-valuenow={current}
      >
        <div className="h-full rounded-full bg-brand-light" style={{ width: `${(current / needed) * 100}%` }} />
      </div>
      <p className="mt-3 text-[13px] text-fg-subtle">
        Cada partida dá {XP.match}, vencer dá mais {XP.win} e vencer como espião, mais {XP.spyWinBonus}. Missões completas também somam. Partidas com menos de{' '}
        {PROFILE_MATCH_MIN.seconds / 60} minuto de investigação e menos de {PROFILE_MATCH_MIN.questions} perguntas não contam.
      </p>
    </Panel>
  );
}

function BigStat({ label, value, accent }: { label: string; value: number | string; accent?: boolean }) {
  return (
    <div className="bg-ink-950/90 p-5">
      <div className="label-file">{label}</div>
      <div className={cn('mt-3 font-code text-[30px] leading-none', accent ? 'text-fg' : 'text-fg-muted')}>{value}</div>
    </div>
  );
}
