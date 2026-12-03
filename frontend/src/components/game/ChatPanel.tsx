import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SendHorizontal } from 'lucide-react';
import { LIMITS } from '@kaizze/shared';
import { useGame } from '@/store/game';
import { request } from '@/lib/socket';
import { toast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { usePlayerColors } from '@/hooks/usePlayerColor';

type ChatItem = ReturnType<typeof useGame.getState>['chat'][number];
const JOINED = / entrou na sala\.$/;

/** Junta avisos seguidos de "fulano entrou na sala." em uma linha só. */
function groupJoins(chat: ChatItem[]): (ChatItem & { grouped?: string })[] {
  const out: (ChatItem & { grouped?: string })[] = [];
  let names: string[] = [];
  let first: ChatItem | null = null;
  const flush = () => {
    if (!first) return;
    if (names.length === 1) out.push(first);
    else {
      const shown = names.length > 3 ? `${names.slice(0, 2).join(', ')} e mais ${names.length - 2}` : `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`;
      out.push({ ...first, grouped: `${shown} entraram na sala.` });
    }
    names = [];
    first = null;
  };
  for (const m of chat) {
    if (m.system && JOINED.test(m.text)) {
      first ??= m;
      names.push(m.text.replace(JOINED, ''));
    } else {
      flush();
      out.push(m);
    }
  }
  flush();
  return out;
}

export function ChatPanel({ className, myId }: { className?: string; myId: string }) {
  const chat = useGame((s) => s.chat);
  const colors = usePlayerColors();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [chat.length]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    try {
      await request('chat:send', { text: value });
      setText('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Mensagem não enviada.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div ref={listRef} className="scrollbar-thin min-h-0 flex-1 space-y-2.5 overflow-y-auto px-1 pb-2" aria-live="polite">
        {chat.length === 0 && <p className="py-6 text-center text-[13px] text-fg-subtle">Nenhuma mensagem ainda.</p>}
        {groupJoins(chat).map((m) =>
          m.system ? (
            <div key={m.id} className="flex items-center gap-2 py-0.5 text-[13px] leading-snug text-fg-subtle">
              <span className="size-1.5 shrink-0 rounded-full bg-paper/40" />
              <span>{m.grouped ?? m.text}</span>
            </div>
          ) : (
            <div key={m.id} className="text-[14px] leading-snug">
              <span className="mr-1.5 font-bold" style={{ color: colors[m.playerId] ?? 'var(--color-fg)' }}>
                {m.nickname}
                {m.playerId === myId && <span className="sr-only"> (você)</span>}
              </span>
              <span className="break-words text-fg-muted">{m.text}</span>
            </div>
          ),
        )}
      </div>
      <form onSubmit={send} className="mt-2 flex items-center gap-2 border-t border-[var(--line)] pt-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={LIMITS.chatMessage.max}
          placeholder="Mensagem para a sala…"
          aria-label="Mensagem"
          className="h-11 min-w-0 flex-1 rounded-[8px] border border-[var(--line)] bg-ink-950/60 px-3 text-[14px] outline-none placeholder:text-fg-subtle focus:border-paper/60"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className="grid size-11 place-items-center rounded-[8px] bg-paper/[0.06] text-fg-muted transition-colors hover:bg-paper/10 hover:text-fg disabled:opacity-40"
          aria-label="Enviar"
        >
          <SendHorizontal className="size-4" />
        </button>
      </form>
    </div>
  );
}
