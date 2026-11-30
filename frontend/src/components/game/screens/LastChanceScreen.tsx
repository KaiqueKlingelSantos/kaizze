import { useState } from 'react';
import { motion } from 'motion/react';
import { Crosshair } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Character } from '@/components/game/Character';
import { CountdownBar } from '@/components/game/Timer';
import { ReactionBar } from '@/components/game/ReactionBar';
import { useRoom } from '@/hooks/useRoom';
import { useAction } from '@/hooks/useAction';
import { useCountdown } from '@/hooks/useCountdown';
import { useTickSound } from '@/hooks/useGameAudio';
import { request } from '@/lib/socket';
import { sfx } from '@/lib/sfx';
import { cn } from '@/lib/cn';
import { LAST_CHANCE_MS } from '@kaizze/shared';

/** O espião foi descoberto e tem alguns segundos para acertar o local. */
export function LastChanceScreen() {
  const { match, myId, byId } = useRoom();
  const [choice, setChoice] = useState<string | null>(null);
  const guess = useAction((locationId: string) => request('game:guess', { locationId }));
  const last = match?.lastChance;
  useTickSound(useCountdown(last?.endsAt), 10);

  if (!match || !last) return null;
  const spy = byId.get(last.spyId);
  const iAmSpy = last.spyId === myId;

  return (
    <div className="mx-auto max-w-[920px] text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        className="relative mx-auto w-fit"
      >
        <div aria-hidden className="absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgb(255_233_168/0.25),transparent_65%)]" />
        {spy && <Character playerId={spy.id} avatar={spy.avatar} size={132} mood="answering" label={iAmSpy ? 'Você' : spy.nickname} />}
        <div className="kz-stamp absolute -bottom-2 left-[62%] whitespace-nowrap rounded-xl border-4 border-danger bg-ink-950/85 px-3 py-1 font-display text-lg font-extrabold tracking-wide text-danger sm:text-xl">
          DESCOBERTO!
        </div>
      </motion.div>

      <h1 className="mt-8 text-[clamp(28px,4.6vw,46px)] font-extrabold leading-tight">
        {iAmSpy ? 'Última chance: onde vocês estão?' : `${spy?.nickname ?? 'O acusado'} era o espião!`}
      </h1>
      <p className="mx-auto mt-3 max-w-lg text-[15px] text-fg-muted">
        {iAmSpy
          ? 'Acerte o local e você vira o jogo. Errou ou o tempo acabou, os investigadores vencem.'
          : 'Mas ainda não acabou: se ele acertar o local agora, o espião vence. Torça.'}
      </p>
      <div className="mx-auto mt-6 max-w-[520px]">
        <CountdownBar endsAt={last.endsAt} totalMs={LAST_CHANCE_MS} />
      </div>

      {iAmSpy ? (
        <>
          <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {match.locationPool.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  sfx.select();
                  setChoice(l.id);
                }}
                className={cn(
                  'rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold transition-all',
                  choice === l.id
                    ? 'bg-violet text-white shadow-[0_4px_0_var(--color-violet-deep)]'
                    : 'bg-ink-850 text-fg ring-1 ring-white/10 hover:-translate-y-0.5 hover:ring-violet/50',
                )}
              >
                {l.name}
              </button>
            ))}
          </div>
          <Button
            variant="signal"
            size="lg"
            className="mt-6"
            icon={<Crosshair className="size-4" />}
            disabled={!choice}
            loading={guess.pending}
            onClick={() => choice && guess.run(choice)}
          >
            Confirmar palpite
          </Button>
        </>
      ) : (
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {match.locationPool.map((l) => (
            <span key={l.id} className="rounded-full bg-ink-850/80 px-3 py-1 text-[12.5px] text-fg-muted ring-1 ring-white/10">
              {l.name}
            </span>
          ))}
        </div>
      )}

      <div className="mt-8 flex justify-center">
        <ReactionBar />
      </div>
    </div>
  );
}
