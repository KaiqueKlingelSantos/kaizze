import { useState } from 'react';
import { Copy, Eye, KeyRound, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/primitives';
import { toast } from '@/components/ui/Toast';
import { api, ApiError } from '@/lib/api';

/**
 * Código de recuperação: é a própria chave secreta do perfil (aleatória,
 * impossível de adivinhar). Com ele, o perfil vai para outro aparelho.
 */
export function RecoveryCode({ token }: { token: string }) {
  const [shown, setShown] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      toast.success('Código copiado. Guarde em um lugar seguro.');
    } catch {
      toast.error('Não foi possível copiar; selecione o código e copie manualmente.');
    }
  };
  return (
    <div className="mt-6 rounded-2xl bg-ink-950/60 p-4 ring-1 ring-white/[0.06]">
      <div className="flex items-center gap-2 text-[14px] font-semibold">
        <KeyRound className="size-4 text-warn" /> Código de recuperação
      </div>
      <p className="mt-1 text-[12.5px] leading-snug text-fg-muted">
        Use para levar este perfil a outro celular ou navegador, ou recuperar depois de limpar os dados.
      </p>
      {shown ? (
        <>
          <code className="mt-3 block select-all break-all rounded-xl bg-ink-900 px-3 py-2.5 font-mono text-[13px] tracking-wide text-fg ring-1 ring-white/10">
            {token}
          </code>
          <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-snug text-warn">
            <ShieldAlert className="mt-px size-3.5 shrink-0" />
            Quem tiver este código entra no seu perfil. Não mande em grupos nem poste.
          </p>
          <Button className="mt-3 w-full" size="sm" variant="secondary" icon={<Copy className="size-4" />} onClick={copy}>
            Copiar código
          </Button>
        </>
      ) : (
        <Button className="mt-3 w-full" size="sm" variant="secondary" icon={<Eye className="size-4" />} onClick={() => setShown(true)}>
          Mostrar código
        </Button>
      )}
    </div>
  );
}

/** Restaurar um perfil existente a partir do código de recuperação. */
export function RestoreProfile({ onRestored }: { onRestored: (token: string) => void }) {
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function restore() {
    const token = code.replace(/\s+/g, '');
    if (token.length < 20) return setError('Código incompleto. Confira se copiou tudo.');
    setPending(true);
    setError(null);
    try {
      await api.profile(token);
      onRestored(token);
      toast.success('Perfil restaurado neste aparelho.');
    } catch (e) {
      setError(e instanceof ApiError && e.status === 404 ? 'Nenhum perfil com esse código.' : 'Não foi possível restaurar agora. Tente de novo.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Panel className="mt-6 p-5">
      <div className="flex items-center gap-2 text-[15px] font-semibold">
        <KeyRound className="size-4 text-warn" /> Já tem um perfil?
      </div>
      <p className="mt-1 text-[13px] leading-snug text-fg-muted">Cole o código de recuperação que aparece no perfil do outro aparelho.</p>
      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          void restore();
        }}
      >
        <input
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError(null);
          }}
          placeholder="Código de recuperação"
          aria-label="Código de recuperação"
          autoComplete="off"
          spellCheck={false}
          className="h-10 min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-ink-950/60 px-3 font-mono text-[13px] outline-none placeholder:font-sans placeholder:text-fg-subtle focus:border-signal/60"
        />
        <Button type="submit" variant="secondary" loading={pending} disabled={!code.trim()}>
          Restaurar
        </Button>
      </form>
      {error && <p className="mt-2 text-[12.5px] text-danger">{error}</p>}
    </Panel>
  );
}
