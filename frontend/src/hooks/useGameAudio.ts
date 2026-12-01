import { useEffect, useRef } from 'react';
import type { Phase, PrivateRole, PublicRoomState } from '@kaizze/shared';
import { music, type Track } from '@/lib/music';
import { sfx } from '@/lib/sfx';
import { useGame } from '@/store/game';

const TRACK_FOR: Partial<Record<Phase, Track>> = {
  lobby: 'lobby',
  reveal: 'reveal',
  investigation: 'investigation',
  voting: 'voting',
  last_chance: 'tension',
};

/** Sons ligados aos eventos da partida (troca de fase, sua vez, mensagens) e trilha de cada fase. */
export function useGameAudio(state: PublicRoomState, role: PrivateRole | null, myId: string) {
  // Trilha: no resultado, silêncio para a vinheta e depois a sala de espera, mais baixa.
  useEffect(() => {
    if (state.phase === 'result') {
      music.play(null);
      const id = window.setTimeout(() => music.play('lobby', 0.6), 3500);
      return () => window.clearTimeout(id);
    }
    music.play(TRACK_FOR[state.phase] ?? null);
  }, [state.phase]);
  useEffect(() => () => music.stop(), []);

  const phase = useRef(state.phase);
  const wasMyTurn = useRef(false);
  const chatLength = useRef(useGame.getState().chat.length);

  useEffect(() => {
    if (phase.current === state.phase) return;
    phase.current = state.phase;
    if (state.phase === 'result') {
      const result = state.match?.result;
      if (!result || !role) return sfx.phase();
      const iWasSpy = result.spyIds.includes(myId);
      return (result.winner === 'spies') === iWasSpy ? sfx.win() : sfx.lose();
    }
    if (state.phase !== 'lobby') sfx.phase();
  }, [state.phase, state.match?.result, role, myId]);

  const turn = state.match?.turn;
  const myTurn =
    state.phase === 'investigation' && !!turn && ((turn.askerId === myId && !turn.targetId) || turn.targetId === myId);
  useEffect(() => {
    if (myTurn && !wasMyTurn.current) {
      sfx.turn();
      try {
        navigator.vibrate?.([120, 80, 120]);
      } catch {
        /* vibração indisponível */
      }
    }
    wasMyTurn.current = myTurn;
  }, [myTurn]);

  // Aba em segundo plano: título pisca "Sua vez!" até o jogador voltar.
  useEffect(() => {
    if (!myTurn) return;
    const original = document.title;
    let on = false;
    const id = window.setInterval(() => {
      if (!document.hidden) {
        document.title = original;
        return;
      }
      on = !on;
      document.title = on ? '🔔 Sua vez! — KAIZZE' : original;
    }, 1000);
    return () => {
      window.clearInterval(id);
      document.title = original;
    };
  }, [myTurn]);

  useEffect(
    () =>
      useGame.subscribe((s) => {
        if (s.chat.length > chatLength.current) {
          const last = s.chat[s.chat.length - 1];
          if (last && !last.system && last.playerId !== myId) sfx.message();
        }
        chatLength.current = s.chat.length;
      }),
    [myId],
  );
}

/** Tique nos últimos segundos de uma contagem regressiva. */
export function useTickSound(ms: number, threshold: number) {
  const last = useRef<number | null>(null);
  const secs = Math.ceil(ms / 1000);
  useEffect(() => {
    if (secs > 0 && secs <= threshold && last.current !== secs) sfx.tick();
    last.current = secs;
  }, [secs, threshold]);
}
