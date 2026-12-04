/**
 * Lugares da mesa 3D. Funções puras: a cena e o React usam a mesma conta.
 */

/** Eu sempre no primeiro lugar; o resto segue a ordem da sala em volta da mesa. */
export function seatOrder<T extends { id: string }>(players: T[], myId: string): T[] {
  const me = players.findIndex((p) => p.id === myId);
  if (me <= 0) return [...players];
  return [...players.slice(me), ...players.slice(0, me)];
}

export interface SeatPos {
  x: number;
  z: number;
  /** Rotação em y para o boneco olhar o centro da mesa. */
  face: number;
}

/**
 * Elipse em volta da mesa oval. O lugar 0 fica do lado da câmera, meio passo
 * deslocado para não tampar a mesa. Em retrato o eixo comprido da mesa gira.
 */
export function seatPositions(n: number, portrait: boolean): SeatPos[] {
  const grow = n > 8 ? 1.12 : 1;
  const rx = (portrait ? 1.4 : 1.95) * grow;
  const rz = (portrait ? 1.95 : 1.4) * grow;
  return Array.from({ length: n }, (_, i) => {
    const a = Math.PI / 2 + ((i + 0.5) * Math.PI * 2) / n;
    const x = Math.cos(a) * rx;
    const z = Math.sin(a) * rz;
    return { x, z, face: Math.atan2(-x, -z) };
  });
}
