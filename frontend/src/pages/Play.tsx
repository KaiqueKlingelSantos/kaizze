import { useShallow } from 'zustand/react/shallow';
import { Backdrop } from '@/components/brand/Backdrops';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, DoorOpen, Plus, RotateCcw } from 'lucide-react';
import { ROOM_CODE_LENGTH, parseRoomCode, type PublicRoomSummary } from '@kaizze/shared';
import { Avatar } from '@/components/brand/Avatar';
import { api } from '@/lib/api';
import { AppHeader } from '@/components/layout/AppHeader';
import { IdentityForm, validateNickname } from '@/components/game/IdentityForm';
import { Button } from '@/components/ui/Button';
import { Field, Panel, Segmented } from '@/components/ui/primitives';
import { toast } from '@/components/ui/Toast';
import { useIdentity } from '@/hooks/useIdentity';
import { request } from '@/lib/socket';
import { storage } from '@/lib/storage';
import { getCosmeticsChoice } from '@/lib/cosmetics';
import { splitCode } from '@/lib/cn';
import { useGame } from '@/store/game';

type Mode = 'create' | 'join';

const BRIEFING = [
  ['Apelido', 'Escolha como os outros vão te chamar. Não precisa de conta.'],
  ['Sala', 'Crie uma e compartilhe o código, ou entre com o código de um amigo.'],
  ['Voz', 'Abram uma chamada no Discord: as perguntas são feitas em voz alta.'],
  ['Sigilo', 'Ao revelar seu papel, garanta que ninguém está vendo sua tela.'],
] as const;

export default function Play() {
  const navigate = useNavigate();
  const identity = useIdentity();
  const { session, state, presence, notice, clearNotice, adopt } = useGame(
    useShallow((s) => ({ session: s.session, state: s.state, presence: s.presence, notice: s.notice, clearNotice: s.clearNotice, adopt: s.adopt })),
  );
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get('modo') === 'entrar' ? 'join' : 'create');
  const [code, setCode] = useState('');
  const [nickError, setNickError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (notice) {
      toast.info(notice);
      clearNotice();
    }
  }, [notice, clearNotice]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    await go(mode, code);
  }

  /** Cria ou entra numa sala (também usado pela lista de salas públicas). */
  async function go(mode: Mode, code: string) {
    const nErr = validateNickname(identity.nickname);
    setNickError(nErr);
    if (nErr) document.getElementById('identity-top')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    let parsedCode: string | null = null;
    if (mode === 'join') {
      parsedCode = parseRoomCode(code);
      setCodeError(parsedCode ? null : 'Código inválido: 6 caracteres, sem 0, O, 1 ou I.');
      if (!parsedCode) return;
    }
    if (nErr) return;

    identity.persist();
    setPending(true);
    try {
      const base = {
        nickname: identity.nickname,
        avatar: identity.avatar,
        ...(storage.profileToken.get() ? { profileToken: storage.profileToken.get()! } : {}),
        cosmetics: getCosmeticsChoice(),
      };
      const data =
        mode === 'create'
          ? await request('room:create', base)
          : await request('room:join', { ...base, code: parsedCode! });
      adopt(data);
      navigate(`/sala/${data.session.code}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Não foi possível continuar.';
      if (mode === 'join' && /sala|código/i.test(message)) setCodeError(message);
      else if (/apelido/i.test(message)) setNickError(message);
      else toast.error(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-dvh">
      <Backdrop scene="city" veil={0.62} />
      <AppHeader>
        <Link to="/#como-jogar" className="hidden text-[13px] text-fg-muted hover:text-fg sm:block">
          Como jogar
        </Link>
      </AppHeader>

      <main className="mx-auto max-w-[1120px] px-4 py-10 sm:px-6 sm:py-16">
        {session && state && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
            <Panel flat className="flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3 text-sm">
                <RotateCcw className="size-4 text-fg-muted" />
                <span>
                  Você ainda está na sala <span className="font-code">{splitCode(session.code)}</span>.
                </span>
              </div>
              <Button size="sm" variant="secondary" onClick={() => navigate(`/sala/${session.code}`)}>
                Voltar para a sala
              </Button>
            </Panel>
          </motion.div>
        )}

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <motion.form
            onSubmit={submit}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.25, 1, 0.5, 1] }}
            className="lg:col-span-7"
            noValidate
          >
            <h1 className="font-display text-[clamp(38px,5vw,60px)] font-extrabold leading-[0.95] tracking-[-0.015em]">
              Quem vai entrar na sala?
            </h1>

            <Panel id="identity-top" className="mt-8 p-5 sm:p-7">
              <IdentityForm
                nickname={identity.nickname}
                avatar={identity.avatar}
                onNickname={(v) => {
                  identity.setNickname(v);
                  if (nickError) setNickError(null);
                }}
                onAvatar={identity.setAvatar}
                error={nickError}
                autoFocus={!identity.nickname}
              />

              <div className="my-7 h-px bg-[var(--line)]" />

              <Segmented
                className="w-full"
                value={mode}
                onChange={(m) => setMode(m)}
                options={[
                  { value: 'create', label: 'Criar sala' },
                  { value: 'join', label: 'Entrar com código' },
                ]}
              />

              <div className="mt-6">
                {mode === 'create' ? (
                  <p className="text-sm leading-relaxed text-fg-muted">
                    Você será o anfitrião: define as regras e inicia a partida. Depois é só enviar o convite.
                  </p>
                ) : (
                  <Field
                    label="Código da sala"
                    placeholder="K7Q2MX"
                    mono
                    value={code}
                    maxLength={ROOM_CODE_LENGTH + 2}
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => {
                      setCode(e.target.value.toUpperCase());
                      if (codeError) setCodeError(null);
                    }}
                    error={codeError}
                  />
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="mt-6 w-full"
                loading={pending}
                icon={mode === 'create' ? <Plus className="size-4" /> : <DoorOpen className="size-4" />}
                trailing={!pending && <ArrowRight className="ml-auto size-4 opacity-60" />}
              >
                {mode === 'create' ? 'Criar sala' : 'Entrar na sala'}
              </Button>
            </Panel>
          </motion.form>

          <motion.aside
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.25, 1, 0.5, 1] }}
            className="lg:col-span-5 lg:pt-[84px]"
          >
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--line)]">
              <LiveStat label="Agentes online" value={presence?.online} />
              <LiveStat label="Salas ativas" value={presence?.rooms} />
            </div>

            <PublicRooms disabled={pending} onJoin={(c) => go('join', c)} />

            <div className="mt-8 rounded-[var(--radius-card)] bg-ink-950/85 px-5 pb-1 pt-4 ring-1 ring-paper/10">
              <div className="label-file mb-1">Briefing rápido</div>
              <ol>
                {BRIEFING.map(([title, text], i) => (
                  <li key={title} className="flex gap-4 border-b border-[var(--line)] py-4 last:border-0">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full border border-paper/40 font-display text-[14px] font-extrabold text-fg">{i + 1}</span>
                    <div>
                      <div className="text-[14.5px] font-medium">{title}</div>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-fg-muted">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </motion.aside>
        </div>
      </main>
    </div>
  );
}

/** Salas abertas por outros jogadores (atualiza a cada 10 s). */
function PublicRooms({ onJoin, disabled }: { onJoin: (code: string) => void; disabled: boolean }) {
  const [rooms, setRooms] = useState<PublicRoomSummary[] | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => api.publicRooms().then((r) => alive && setRooms(r)).catch(() => alive && setRooms([]));
    load();
    const id = window.setInterval(load, 10_000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);
  return (
    <div className="mt-8">
      <div className="mb-2 flex items-baseline justify-between">
        <div className="label-file">Salas abertas</div>
        <span className="text-[13px] text-fg-subtle">Sem grupo? Entre numa destas</span>
      </div>
      {rooms === null ? (
        <p className="text-sm text-fg-subtle">Procurando salas…</p>
      ) : rooms.length === 0 ? (
        <p className="rounded-[var(--radius-card)] bg-ink-900/80 p-4 text-[14px] text-fg-muted ring-1 ring-paper/10">
          Nenhuma sala pública agora. Crie a sua e marque <b className="text-fg">Sala pública</b> nas regras para aparecer aqui.
        </p>
      ) : (
        <ul className="space-y-2">
          {rooms.map((r) => (
            <li key={r.code} className="flex items-center gap-3 rounded-[var(--radius-card)] bg-ink-900/85 p-3 ring-1 ring-paper/10">
              <Avatar id={r.hostAvatar} size={40} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-semibold">Sala de {r.hostNickname}</div>
                <div className="text-[13px] text-fg-subtle">
                  {r.players}/{r.maxPlayers} agentes{r.textMode ? ', modo texto' : ''}
                </div>
              </div>
              <Button size="sm" variant="secondary" disabled={disabled} onClick={() => onJoin(r.code)}>
                Entrar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LiveStat({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="bg-ink-950/90 p-5">
      <div className="label-file flex items-center gap-1.5">
        <span className={value === undefined ? 'size-1.5 rounded-full bg-fg-subtle' : 'size-1.5 rounded-full bg-ok'} />
        {label}
      </div>
      <div className="mt-2 font-code text-[28px] leading-none">
        {value ?? <span className="text-fg-subtle">—</span>}
      </div>
    </div>
  );
}
