import type { Room } from './model';

/*
 * Foto da sala para guardar no banco: Map e Set viram marcadores JSON e
 * voltam ao formato original na leitura. Ao restaurar, os prazos andam
 * junto com o tempo em que o servidor ficou fora, para ninguém perder
 * tempo de partida por causa de um reinício.
 */

export const SNAPSHOT_VERSION = 1;

export interface RoomSnapshotData {
  v: number;
  savedAt: number;
  room: unknown;
}

function replacer(_key: string, value: unknown): unknown {
  if (value instanceof Map) return { __map: [...value.entries()] };
  if (value instanceof Set) return { __set: [...value.values()] };
  return value;
}

function reviver(_key: string, value: unknown): unknown {
  if (value && typeof value === 'object') {
    const v = value as { __map?: [unknown, unknown][]; __set?: unknown[] };
    if (Array.isArray(v.__map)) return new Map(v.__map);
    if (Array.isArray(v.__set)) return new Set(v.__set);
  }
  return value;
}

export function snapshotRoom(room: Room, now: number): RoomSnapshotData {
  return { v: SNAPSHOT_VERSION, savedAt: now, room: JSON.parse(JSON.stringify(room, replacer)) };
}

/** Recria a sala da foto, com os prazos deslocados pelo tempo fora do ar. */
export function restoreRoom(data: RoomSnapshotData, now: number): Room {
  if (data.v !== SNAPSHOT_VERSION) throw new Error(`versão de snapshot desconhecida: ${data.v}`);
  const room = JSON.parse(JSON.stringify(data.room), reviver) as Room;
  const shift = Math.max(0, now - data.savedAt);
  const m = room.match;
  if (m && shift > 0) {
    m.revealEndsAt += shift;
    if (m.endsAt !== null) m.endsAt += shift;
    if (m.investigationStartedAt !== null) m.investigationStartedAt += shift;
    if (m.turn?.endsAt != null) m.turn.endsAt += shift;
    if (m.voting) m.voting.endsAt += shift;
    if (m.lastChance) m.lastChance.endsAt += shift;
  }
  room.lastActivityAt = now;
  return room;
}
