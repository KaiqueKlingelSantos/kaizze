import { create } from 'zustand';
import type { ChatMessage, JoinedPayload, PrivateRole, PublicRoomState, SessionCredentials } from '@kaizze/shared';
import { LIMITS } from '@kaizze/shared';
import { request, socket } from '@/lib/socket';
import { storage } from '@/lib/storage';

type Connection = 'idle' | 'connecting' | 'online' | 'reconnecting';

interface GameStore {
  connection: Connection;
  presence: { online: number; rooms: number } | null;
  session: SessionCredentials | null;
  state: PublicRoomState | null;
  role: PrivateRole | null;
  myVote: string | null;
  chat: ChatMessage[];
  /** Diferença (ms) entre o relógio do servidor e o local. */
  clockOffset: number;
  notice: string | null;
  resuming: boolean;

  adopt(payload: JoinedPayload): void;
  leave(): Promise<void>;
  clearNotice(): void;
}

export const useGame = create<GameStore>((set, get) => ({
  connection: 'idle',
  presence: null,
  session: storage.session.get(),
  state: null,
  role: null,
  myVote: null,
  chat: [],
  clockOffset: 0,
  notice: null,
  resuming: false,

  adopt({ session, state }) {
    storage.session.set(session);
    set({ session, state, clockOffset: state.serverNow - Date.now() });
  },

  async leave() {
    try {
      if (get().session) await request('room:leave', {});
    } catch {
      /* mesmo offline, limpamos o estado local */
    }
    storage.session.set(null);
    set({ session: null, state: null, role: null, chat: [], myVote: null });
  },

  clearNotice: () => set({ notice: null }),
}));

/** Tenta retomar a sessão salva (após recarregar a página ou cair a conexão). */
async function resume() {
  const session = useGame.getState().session;
  if (!session) return;
  useGame.setState({ resuming: true });
  try {
    const data = await request('room:resume', session);
    useGame.getState().adopt(data);
  } catch {
    storage.session.set(null);
    useGame.setState({
      session: null,
      state: null,
      role: null,
      chat: [],
      notice: 'Sua sessão anterior expirou. Entre novamente na sala.',
    });
  } finally {
    useGame.setState({ resuming: false });
  }
}

let wired = false;

/** Liga os eventos do socket ao store. Idempotente. */
export function connectRealtime() {
  if (wired) return;
  wired = true;

  socket.on('connect', () => {
    useGame.setState({ connection: 'online' });
    void resume();
  });
  socket.on('disconnect', () => useGame.setState({ connection: 'reconnecting' }));
  socket.io.on('reconnect_attempt', () => useGame.setState({ connection: 'reconnecting' }));

  socket.on('room:state', (state) =>
    useGame.setState({ state, clockOffset: state.serverNow - Date.now() }),
  );
  socket.on('game:role', (role) => useGame.setState({ role }));
  socket.on('game:myVote', ({ targetId }) => useGame.setState({ myVote: targetId }));
  socket.on('chat:history', (chat) => useGame.setState({ chat }));
  socket.on('chat:message', (msg) =>
    useGame.setState((s) => ({ chat: [...s.chat, msg].slice(-LIMITS.chatHistory) })),
  );
  socket.on('presence:count', (presence) => useGame.setState({ presence }));
  socket.on('room:kicked', ({ reason }) => {
    storage.session.set(null);
    useGame.setState({ session: null, state: null, role: null, chat: [], notice: reason });
  });

  useGame.setState({ connection: 'connecting' });
  socket.connect();
}
