import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, DatabaseZap, Loader2, Save, UserPlus } from 'lucide-react';
import type { MatchHistoryEntry, ProfileStats } from '@kaizze/shared';
import { AppHeader } from '@/components/layout/AppHeader';
import { Avatar } from '@/components/brand/Avatar';
import { IdentityForm, validateNickname } from '@/components/game/IdentityForm';
import { Button } from '@/components/ui/Button';
import { FileLabel, Panel, Tag } from '@/components/ui/primitives';
import { toast } from '@/components/ui/Toast';
import { useIdentity } from '@/hooks/useIdentity';
import { api, ApiError } from '@/lib/api';
import { storage } from '@/lib/storage';
import { formatDuration } from '@/lib/cn';

type Status = 'loading' | 'none' | 'ready' | 'disabled' | 'error';

export default function Profile() {
  const identity = useIdentity();
  const [token, setToken] = useState(storage.profileToken.get());
  const [status, setStatus] = useState<Status>('loading');
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [history, setHistory] = useState<MatchHistoryEntry[]>([]);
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
      const [s, h] = await Promise.all([api.profile(t), api.history(t)]);
      setStats(s);
      setHistory(h);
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
      <AppHeader>
        <Link to="/jogar">
          <Button size="sm" variant="primary" trailing={<ArrowRight className="size-3.5" />}>
            Jogar
          </Button>
        </Link>
      </AppHeader>

      <main className="mx-auto max-w-[1080px] px-4 py-10 sm:px-6 sm:py-16">
        <FileLabel index="Perfil">Dossiê do agente</FileLabel>
        <h1 className="mt-4 text-[clamp(30px,4vw,44px)] font-medium leading-[1.05] tracking-[-0.035em]">
          Seu histórico <span className="font-serif font-normal italic text-paper">de casos.</span>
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
          <Panel className="mt-10 max-w-xl p-6" marks>
            <DatabaseZap className="size-5 text-warn" />
            <h2 className="mt-4 text-lg font-medium">Perfis indisponíveis neste servidor</h2>
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">
              O jogo funciona normalmente, mas este servidor não tem banco de dados configurado, então estatísticas e histórico
              não são registrados. Quem hospeda deve definir <code className="font-mono text-fg">DATABASE_URL</code> no backend.
            </p>
          </Panel>
        )}

        {status === 'none' && (
          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            <Panel className="p-5 sm:p-7 lg:col-span-7" marks>
              <h2 className="text-lg font-medium">Criar perfil (opcional)</h2>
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
                <li>Taxa de vitória</li>
                <li>Histórico das últimas 20 partidas</li>
              </ul>
              <p className="mt-6 text-xs text-fg-subtle">
                Login com conta será adicionado em uma versão futura; seu histórico poderá ser vinculado a ela.
              </p>
            </div>
          </div>
        )}

        {status === 'ready' && stats && (
          <div className="mt-10 space-y-6">
            <div className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-5">
              <BigStat label="Partidas" value={stats.gamesPlayed} />
              <BigStat label="Taxa de vitória" value={`${stats.winRate}%`} accent />
              <BigStat label="Vitórias · investigador" value={stats.winsInvestigator} />
              <BigStat label="Vitórias · espião" value={stats.winsSpy} />
              <BigStat label="Partidas como espião" value={stats.gamesAsSpy} />
            </div>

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
                            <th key={h} className="border-b border-[var(--line)] py-2.5 pr-4 font-mono text-[10.5px] font-normal uppercase tracking-[0.12em]">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((m) => (
                          <tr key={m.id} className="border-b border-[var(--line)] last:border-0">
                            <td className="py-3 pr-4 font-mono text-[12px] text-fg-muted">
                              {new Date(m.endedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                            </td>
                            <td className="py-3 pr-4">{m.locationName}</td>
                            <td className="py-3 pr-4">
                              <Tag tone={m.wasSpy ? 'violet' : 'signal'}>{m.wasSpy ? 'Espião' : 'Investigador'}</Tag>
                            </td>
                            <td className="py-3 pr-4">
                              <span className={m.won ? 'text-ok' : 'text-fg-subtle'}>{m.won ? 'Vitória' : 'Derrota'}</span>
                            </td>
                            <td className="py-3 pr-4 font-mono text-[12px] text-fg-muted">{formatDuration(m.durationSec)}</td>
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
              </Panel>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function BigStat({ label, value, accent }: { label: string; value: number | string; accent?: boolean }) {
  return (
    <div className="bg-ink-950/90 p-5">
      <div className="label-file">{label}</div>
      <div className={`mt-3 font-mono text-[30px] leading-none tabular-nums tracking-tight ${accent ? 'text-signal' : ''}`}>{value}</div>
    </div>
  );
}
