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
import { LocationBadge } from '@/components/game/LocationArt';
import { secretTerms } from '@/lib/secret';
import { LAST_CHANCE_MS } from '@kaizze/shared';

/** O espião foi descoberto e tem alguns segundos para acertar o local. */
export function LastChanceScreen() {
  const { match, myId, byId, state } = useRoom();
  const terms = secretTerms(state.settings.mode);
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
        {spy && <Character playerId={spy.id} avatar={spy.avatar} size={132} mood="answering" label={iAmSpy ? 'Você' : spy.nickname} cosmetics={spy.cosmetics} />}
        <div className="kz-stamp absolute -bottom-2 left-[34%] -rotate-6 whitespace-nowrap rounded-[3px] border-[3px] border-danger-fill bg-paper px-2 py-0.5 font-code text-[15px] text-danger-fill sm:left-[62%] sm:px-2.5 sm:text-[19px]">
          DESCOBERTO
        </div>
      </motion.div>

      <h1 className="mt-8 font-display text-[clamp(34px,5.4vw,56px)] font-extrabold leading-[0.98]">
        {iAmSpy ? terms.lastChance : `${spy?.nickname ?? 'O acusado'} era o espião!`}
      </h1>
      <p className="mx-auto mt-3 max-w-lg text-[15px] text-fg-muted">
        {iAmSpy
          ? terms.lastChanceHint
          : `Mas ainda não acabou: se ele acertar o ${terms.champion ? 'campeão' : 'local'} agora, o espião vence. Torça.`}
      </p>
      <div className="mx-auto mt-6 max-w-[520px]">
        <CountdownBar endsAt={last.endsAt} totalMs={LAST_CHANCE_MS} />
      </div>

      {iAmSpy ? (
        <>
          <div className="mt-8 grid grid-cols-2 gap-2.5 text-left sm:grid-cols-3 md:grid-cols-4">
            {match.locationPool.map((l) => {
              const chosen = choice === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => {
                    sfx.select();
                    setChoice(l.id);
                  }}
                  className={cn(
                    'flex min-h-12 items-center gap-2.5 rounded-[8px] p-2 pr-3 text-left text-[14px] font-semibold leading-tight transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.97]',
                    chosen
                      ? 'bg-violet-fill text-white ring-2 ring-paper/80'
                      : 'bg-ink-850 text-fg ring-1 ring-paper/10 hover:ring-violet/60',
                  )}
                >
                  <LocationBadge id={l.id} size={38} />
                  <span className="min-w-0 flex-1">{l.name}</span>
                </button>
              );
            })}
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
            <span key={l.id} className="inline-flex items-center gap-2 rounded-full bg-ink-850/80 py-1 pl-1 pr-3 text-[13px] text-fg-muted ring-1 ring-paper/10">
              <LocationBadge id={l.id} size={22} />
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
