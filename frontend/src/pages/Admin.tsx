import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { KeyRound, LogOut, RefreshCw } from 'lucide-react';
import { FRAME_RULES, STICKER_RULES, TITLE_RULES, type FrameId, type StickerId, type TitleId } from '@kaizze/shared';
import { Backdrop } from '@/components/brand/Backdrops';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button } from '@/components/ui/Button';
import { Field, Panel, Segmented, StatusDot } from '@/components/ui/primitives';
import { fetchHealth, fetchMetrics, type Health, type MetricsFailure } from '@/lib/adminApi';
import { summarize, type DayPoint, type Retention, type Summary } from '@/lib/adminMetrics';
import { cn } from '@/lib/cn';

/** A chave fica só nesta aba (some quando ela fecha) e nunca vai para o código. */
const KEY_STORAGE = 'kaizze.adminKey';
const readKey = () => {
  try {
    return sessionStorage.getItem(KEY_STORAGE);
  } catch {
    return null;
  }
};
const writeKey = (v: string | null) => {
  try {
    if (v) sessionStorage.setItem(KEY_STORAGE, v);
    else sessionStorage.removeItem(KEY_STORAGE);
  } catch {
    /* aba privada: a chave vale só até recarregar */
  }
};

const FAILURES: Record<MetricsFailure, string> = {
  wrong_key: 'Chave errada. Confira a que está no Render, em Environment → METRICS_TOKEN.',
  not_configured: 'A leitura está desligada: falta a variável METRICS_TOKEN no Render. Passo a passo em docs/OPERATIONS.md, seção 8.',
  no_database: 'O servidor está sem banco de dados, então não há números guardados.',
  offline: 'O servidor não respondeu. No plano grátis ele leva até 1 minuto para acordar: tente de novo.',
};

const PERIODS = [
  { value: '7', label: '7\u00a0dias' },
  { value: '30', label: '30\u00a0dias' },
  { value: '90', label: '90\u00a0dias' },
] as const;
type Period = (typeof PERIODS)[number]['value'];

const int = new Intl.NumberFormat('pt-BR');
const pct = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 });
const rate = (v: number | null) => (v === null ? '—' : pct.format(v));
const shortDay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

function uptimeText(sec: number): string {
  if (sec < 60) return `${sec} s`;
  if (sec < 3600) return `${Math.floor(sec / 60)} min`;
  if (sec < 86_400) return `${Math.floor(sec / 3600)} h ${Math.floor((sec % 3600) / 60)} min`;
  return `${Math.floor(sec / 86_400)} dias`;
}

const DEVICE_LABEL = { mobile: 'Celular', tablet: 'Tablet', desktop: 'Computador' } as const;
const KIND_LABEL = { frame: 'Moldura', sticker: 'Adesivo', title: 'Título' } as const;
function cosmeticName(kind: 'frame' | 'sticker' | 'title', id: string): string {
  const rules = kind === 'frame' ? FRAME_RULES : kind === 'sticker' ? STICKER_RULES : TITLE_RULES;
  return (rules as Record<FrameId | StickerId | TitleId, { label: string }>)[id as FrameId]?.label ?? id;
}

export default function Admin() {
  const [key, setKey] = useState<string | null>(readKey);
  const [period, setPeriod] = useState<Period>('30');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [failure, setFailure] = useState<MetricsFailure | null>(null);
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState<Health | null | 'loading'>('loading');

  const load = useCallback(async (k: string, days: number) => {
    setLoading(true);
    setFailure(null);
    const [res, h] = await Promise.all([fetchMetrics(k, days), fetchHealth()]);
    setHealth(h);
    setLoading(false);
    if (res.ok) {
      setSummary(summarize(res.rows, days));
      return;
    }
    setSummary(null);
    setFailure(res.reason);
    if (res.reason === 'wrong_key') {
      writeKey(null);
      setKey(null);
    }
  }, []);

  useEffect(() => {
    if (key) void load(key, Number(period));
    else void fetchHealth().then(setHealth);
  }, [key, period, load]);

  const signOut = () => {
    writeKey(null);
    setKey(null);
    setSummary(null);
    setFailure(null);
  };

  return (
    <div className="min-h-dvh">
      <Backdrop scene="city" veil={0.92} />
      <AppHeader />
      <main className="mx-auto max-w-[1080px] px-4 pb-16 pt-8 sm:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[clamp(32px,4.4vw,44px)] font-extrabold leading-none">Painel</h1>
            <p className="mt-2 text-[14.5px] text-fg-muted">Uso do KAIZZE por dia, no horário de Brasília. Só contagens: nenhum apelido, IP ou conversa.</p>
          </div>
          {key && (
            <div className="flex flex-wrap items-center gap-2">
              <Segmented value={period} options={[...PERIODS]} onChange={setPeriod} disabled={loading} />
              <Button size="sm" variant="secondary" icon={<RefreshCw className={cn('size-4', loading && 'animate-spin')} />} disabled={loading} onClick={() => void load(key, Number(period))}>
                Atualizar
              </Button>
              <Button size="sm" variant="ghost" icon={<LogOut className="size-4" />} onClick={signOut}>
                Sair
              </Button>
            </div>
          )}
        </div>

        <ServerStatus health={health} />

        {!key ? (
          <KeyForm
            error={failure ? FAILURES[failure] : null}
            onSubmit={(k) => {
              writeKey(k);
              setKey(k);
            }}
          />
        ) : failure ? (
          <Panel flat className="mt-6 p-5" role="alert">
            <p className="text-[15px]">{FAILURES[failure]}</p>
            <Button className="mt-4" size="sm" onClick={() => void load(key, Number(period))} loading={loading}>
              Tentar de novo
            </Button>
          </Panel>
        ) : !summary ? (
          <p className="mt-8 text-fg-muted" role="status">
            Carregando os números… Se o servidor estava dormindo, pode levar até 1 minuto.
          </p>
        ) : (
          <Dashboard summary={summary} />
        )}
      </main>
    </div>
  );
}

function KeyForm({ error, onSubmit }: { error: string | null; onSubmit: (key: string) => void }) {
  const [value, setValue] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const k = value.trim();
    if (k) onSubmit(k);
  };
  return (
    <Panel flat className="mt-6 max-w-[480px] p-5">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label="Chave das métricas"
          type="password"
          autoComplete="current-password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={error}
          hint="A mesma do METRICS_TOKEN no Render. Fica só nesta aba e some quando ela fecha."
        />
        <Button type="submit" variant="primary" icon={<KeyRound className="size-4" />} disabled={!value.trim()}>
          Ver os números
        </Button>
      </form>
    </Panel>
  );
}

function ServerStatus({ health }: { health: Health | null | 'loading' }) {
  if (health === 'loading') {
    return (
      <p className="mt-6 text-[14px] text-fg-subtle" role="status">
        Consultando o servidor…
      </p>
    );
  }
  const up = !!health && health.status === 'ok';
  return (
    <Panel flat className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 text-[14px]">
      <span className="flex items-center gap-2 font-semibold">
        <StatusDot online={up} />
        {up ? 'Servidor no ar' : 'Servidor fora do ar ou acordando'}
      </span>
      {health && (
        <>
          <span className="text-fg-muted">Ligado há {uptimeText(health.uptime)}</span>
          <span className="text-fg-muted">Versão {health.version}</span>
          <span className="text-fg-muted">Banco {health.database === 'up' ? 'ok' : health.database === 'down' ? 'com falha' : 'desligado'}</span>
          <span className="text-fg-muted">
            Agora: {int.format(health.online)} {health.online === 1 ? 'conectado' : 'conectados'}, {int.format(health.rooms)} {health.rooms === 1 ? 'sala' : 'salas'}
          </span>
        </>
      )}
    </Panel>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <Panel flat className="p-4">
      <div className="text-[13.5px] text-fg-muted">{label}</div>
      <div className="mt-1 font-display text-[30px] font-extrabold leading-none tabular-nums">{value}</div>
      {detail && <div className="mt-1.5 text-[13px] text-fg-subtle">{detail}</div>}
    </Panel>
  );
}

function Dashboard({ summary: s }: { summary: Summary }) {
  const t = (e: string) => s.totals[e] ?? 0;
  return (
    <div className="mt-6 flex flex-col gap-6">
      <section aria-label="Totais do período" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Perfis ativos" value={int.format(t('profile_active'))} detail="Soma dos dias: quem volta em 3 dias conta 3 vezes" />
        <Stat label="Perfis novos" value={int.format(t('user_registered'))} />
        <Stat label="Salas criadas" value={int.format(t('room_created'))} detail={`${int.format(t('room_joined'))} entradas em salas`} />
        <Stat label="Partidas iniciadas" value={int.format(t('match_started'))} />
        <Stat label="Partidas concluídas" value={int.format(t('match_completed'))} detail={`${rate(s.completionRate)} das iniciadas`} />
        <Stat label="Abandonadas" value={int.format(t('match_abandoned'))} detail={`${rate(s.abandonRate)} das iniciadas`} />
        <Stat label="Convites" value={int.format(t('invite_sent'))} detail={`${int.format(t('invite_accepted'))} entraram pelo link`} />
        <Stat label="Erros no navegador" value={int.format(t('client_error'))} detail="Detalhes no log do Render" />
      </section>

      <Panel flat className="p-4 sm:p-5">
        <h2 className="text-[17px] font-bold">Partidas concluídas por dia</h2>
        <p className="mt-1 text-[13.5px] text-fg-subtle">Passe o dedo ou o mouse numa barra para ver iniciadas e abandonadas.</p>
        <DailyBars daily={s.daily} />
        <DailyTable daily={s.daily} />
      </Panel>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel flat className="p-4 sm:p-5">
          <h2 className="text-[17px] font-bold">Retenção</h2>
          <p className="mt-1 text-[13.5px] text-fg-subtle">Perfis que voltaram 1, 7 ou 30 dias depois de criados, entre os criados no período.</p>
          <dl className="mt-4 grid grid-cols-3 gap-3">
            <RetentionCell label="D1" r={s.retention.d1} />
            <RetentionCell label="D7" r={s.retention.d7} />
            <RetentionCell label="D30" r={s.retention.d30} />
          </dl>
        </Panel>

        <Panel flat className="p-4 sm:p-5">
          <h2 className="text-[17px] font-bold">Aparelhos</h2>
          <p className="mt-1 text-[13.5px] text-fg-subtle">Visitas ao site por tipo de aparelho.</p>
          {s.devices.every((d) => d.count === 0) ? (
            <p className="mt-4 text-[14px] text-fg-muted">Nenhuma visita no período.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {s.devices.map((d) => (
                <li key={d.device}>
                  <div className="flex justify-between text-[14px]">
                    <span>{DEVICE_LABEL[d.device]}</span>
                    <span className="tabular-nums text-fg-muted">
                      {pct.format(d.share)} ({int.format(d.count)})
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-paper/[0.08]">
                    <div className="h-2 rounded-full bg-brand-light" style={{ width: `${d.share * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel flat className="p-4 sm:p-5">
        <h2 className="text-[17px] font-bold">Enfeites mais usados</h2>
        <p className="mt-1 text-[13.5px] text-fg-subtle">Quantas vezes cada um entrou numa sala. Os padrões (sem enfeite) não contam.</p>
        {s.cosmetics.length === 0 ? (
          <p className="mt-4 text-[14px] text-fg-muted">Ninguém entrou numa sala com enfeite no período.</p>
        ) : (
          <table className="mt-4 w-full text-left text-[14px]">
            <thead className="text-fg-subtle">
              <tr>
                <th className="pb-2 font-medium">Enfeite</th>
                <th className="pb-2 font-medium">Tipo</th>
                <th className="pb-2 text-right font-medium">Usos</th>
              </tr>
            </thead>
            <tbody>
              {s.cosmetics.map((c) => (
                <tr key={`${c.kind}:${c.id}`} className="border-t border-paper/10">
                  <td className="py-2">{cosmeticName(c.kind, c.id)}</td>
                  <td className="py-2 text-fg-muted">{KIND_LABEL[c.kind]}</td>
                  <td className="py-2 text-right tabular-nums">{int.format(c.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <p className="text-[13px] leading-relaxed text-fg-subtle">
        Números aproximados: quem usa "não rastrear" no navegador não envia visitas, convites nem tutorial, e as contagens do dia entram no banco a cada
        minuto. Disponibilidade ao longo do tempo precisa de um monitor externo: o servidor não consegue contar o tempo em que esteve fora do ar.
      </p>
    </div>
  );
}

function RetentionCell({ label, r }: { label: string; r: Retention }) {
  return (
    <div>
      <dt className="text-[13.5px] text-fg-muted">{label}</dt>
      <dd className="mt-1 font-display text-[26px] font-extrabold leading-none tabular-nums">{rate(r.rate)}</dd>
      <dd className="mt-1 text-[12.5px] text-fg-subtle">{r.base ? `${int.format(r.returned)} de ${int.format(r.base)}` : 'Sem perfis novos para comparar'}</dd>
    </div>
  );
}

const CHART_H = 160;

/** Barras de uma série só: sem legenda; o número de cada dia aparece ao tocar e na tabela. */
function DailyBars({ daily }: { daily: DayPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const tipId = useId();
  const max = Math.max(1, ...daily.map((d) => d.completed));
  const n = daily.length;
  const w = 100 / n;
  const current = hover === null ? null : daily[hover]!;
  return (
    <div className="relative mt-4">
      <div className="flex items-stretch gap-2">
        <div className="flex w-7 flex-col justify-between text-right text-[12px] tabular-nums text-fg-subtle" aria-hidden>
          <span>{int.format(max)}</span>
          <span>0</span>
        </div>
        <svg
          className="h-[160px] flex-1 overflow-visible"
          viewBox={`0 0 100 ${CHART_H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Partidas concluídas por dia, de ${shortDay(daily[0]!.day)} a ${shortDay(daily[n - 1]!.day)}. Máximo de ${int.format(max)} num dia.`}
          aria-describedby={current ? tipId : undefined}
          onPointerLeave={() => setHover(null)}
        >
          <line x1="0" x2="100" y1="0.5" y2="0.5" stroke="rgb(237 240 251 / 0.1)" vectorEffect="non-scaling-stroke" />
          <line x1="0" x2="100" y1={CHART_H} y2={CHART_H} stroke="rgb(237 240 251 / 0.28)" vectorEffect="non-scaling-stroke" />
          {daily.map((d, i) => {
            const h = (d.completed / max) * (CHART_H - 2);
            return (
              <g key={d.day}>
                {h > 0 && (
                  <rect
                    x={i * w + w * 0.12}
                    width={w * 0.76}
                    y={CHART_H - h}
                    height={h}
                    rx={Math.min(1.2, w * 0.3)}
                    fill={hover === i ? '#c7beff' : '#a396ff'}
                  />
                )}
                {/* Área de toque maior que a barra: a coluna inteira. */}
                <rect x={i * w} width={w} y={0} height={CHART_H} fill="transparent" onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-1.5 flex justify-between pl-9 text-[12px] tabular-nums text-fg-subtle" aria-hidden>
        <span>{shortDay(daily[0]!.day)}</span>
        {n > 2 && <span>{shortDay(daily[Math.floor(n / 2)]!.day)}</span>}
        <span>{shortDay(daily[n - 1]!.day)}</span>
      </div>
      {current && (
        <div
          id={tipId}
          role="status"
          className="pointer-events-none absolute top-0 z-10 rounded-[8px] border border-paper/15 bg-ink-900 px-3 py-2 text-[13px] shadow-lg"
          style={{ left: `clamp(2.25rem, calc(2.25rem + ${(hover! + 0.5) * w}% - 70px), calc(100% - 130px))` }}
        >
          <div className="font-semibold">{shortDay(current.day)}</div>
          <div className="tabular-nums text-fg-muted">{int.format(current.completed)} concluídas</div>
          <div className="tabular-nums text-fg-muted">{int.format(current.started)} iniciadas</div>
          <div className="tabular-nums text-fg-muted">{int.format(current.abandoned)} abandonadas</div>
        </div>
      )}
    </div>
  );
}

/** A mesma informação do gráfico em tabela (acessível e para conferir número a número). */
function DailyTable({ daily }: { daily: DayPoint[] }) {
  return (
    <details className="mt-4">
      <summary className="kz-hit relative w-fit cursor-pointer text-[14px] font-medium text-fg-muted hover:text-fg">Ver dia a dia</summary>
      <div className="mt-3 max-h-[320px] overflow-auto">
        <table className="w-full min-w-[480px] text-left text-[13.5px] tabular-nums">
          <thead className="sticky top-0 bg-ink-900 text-fg-subtle">
            <tr>
              <th className="py-1.5 font-medium">Dia</th>
              <th className="py-1.5 text-right font-medium">Ativos</th>
              <th className="py-1.5 text-right font-medium">Novos</th>
              <th className="py-1.5 text-right font-medium">Iniciadas</th>
              <th className="py-1.5 text-right font-medium">Concluídas</th>
              <th className="py-1.5 text-right font-medium">Abandonadas</th>
              <th className="py-1.5 text-right font-medium">Erros</th>
            </tr>
          </thead>
          <tbody>
            {[...daily].reverse().map((d) => (
              <tr key={d.day} className="border-t border-paper/10">
                <td className="py-1.5">{shortDay(d.day)}</td>
                <td className="py-1.5 text-right">{d.active}</td>
                <td className="py-1.5 text-right">{d.registered}</td>
                <td className="py-1.5 text-right">{d.started}</td>
                <td className="py-1.5 text-right">{d.completed}</td>
                <td className="py-1.5 text-right">{d.abandoned}</td>
                <td className="py-1.5 text-right">{d.errors}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
