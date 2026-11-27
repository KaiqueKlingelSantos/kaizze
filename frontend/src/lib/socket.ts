import { io, type Socket } from 'socket.io-client';
import type { Ack, ClientToServerEvents, ErrorCode, ServerToClientEvents } from '@kaizze/shared';
import { SERVER_URL } from './config';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export const socket: GameSocket = io(SERVER_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionDelay: 600,
  reconnectionDelayMax: 5000,
  timeout: 10_000,
});

export class RequestError extends Error {
  constructor(
    public readonly code: ErrorCode | 'timeout' | 'offline',
    message: string,
  ) {
    super(message);
  }
}

type PayloadOf<E extends keyof ClientToServerEvents> = Parameters<ClientToServerEvents[E]>[0];
type DataOf<E extends keyof ClientToServerEvents> =
  Parameters<ClientToServerEvents[E]>[1] extends (res: Ack<infer T>) => void ? T : never;

/** Emite um evento e aguarda o ack do servidor como Promise. */
export function request<E extends keyof ClientToServerEvents>(event: E, payload: PayloadOf<E>): Promise<DataOf<E>> {
  return new Promise((resolve, reject) => {
    if (!socket.connected) {
      reject(new RequestError('offline', 'Sem conexão com o servidor. Tentando reconectar…'));
      return;
    }
    const timed = socket.timeout(8000);
    const emit = timed.emit.bind(timed) as unknown as (
      e: E,
      p: PayloadOf<E>,
      cb: (err: Error | null, res: Ack<DataOf<E>>) => void,
    ) => void;
    emit(event, payload, (err, res) => {
      if (err) return reject(new RequestError('timeout', 'O servidor demorou a responder.'));
      if (!res.ok) return reject(new RequestError(res.error.code, res.error.message));
      resolve(('data' in res ? res.data : undefined) as DataOf<E>);
    });
  });
}
