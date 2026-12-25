import { useEffect, useRef, useState } from 'react';
import { useDialogFocus } from '../../../hooks/useDialogFocus';
import { formatWhen, nextToVote, sectionLook } from '../model/awards';
import { headshotFor } from '../model/builtInHeadshots';
import type { StudentAwardCategory } from '../model/types';
import FinalistAvatar from './FinalistAvatar';

const CHEERS = ['Locked in 🔒', 'Good taste 👀', 'Noted ✍️', 'Say no more 🤝', 'Solid pick 🔥', 'We heard you 📣'];
const SPARK_COLOURS = ['#7c3aed', '#f59e0b', '#ec4899', '#0ea5e9', '#10b981', '#f43f5e'];
const SPARKS = Array.from({ length: 12 }, (_, index) => index);
/** Long enough to enjoy the tick, short enough to keep moving. */
const MOVE_ON_MS = 1_100;

function Sparks() {
  return (
    <span aria-hidden="true" className="absolute inset-0 pointer-events-none">
      {SPARKS.map((index) => <i key={index} className="nx-spark" style={{ '--turn': `${index * 30}deg`, background: SPARK_COLOURS[index % SPARK_COLOURS.length] } as React.CSSProperties} />)}
    </span>
  );
}

/** The awards of one section, one on the screen at a time. A tap is the vote; there is nothing else to submit. */
export default function VotingFlow({ section, categories, next, closesAt, savingIds, onVote, onNext, onClose }: {
  section: string;
  categories: StudentAwardCategory[];
  /** Another section with votes left, if there is one. */
  next: string | null;
  closesAt: string;
  savingIds: string[];
  onVote: (categoryId: string, finalistId: string) => void;
  onNext: () => void;
  onClose: () => void;
}) {
  // Null is the last screen, with this section's votes.
  const [currentId, setCurrentId] = useState<string | null>(() => nextToVote(categories, null)?.id ?? null);
  // Opened from the last screen: looking through the votes to change some, or a run through the skipped ones.
  const [visit, setVisit] = useState<'edit' | 'skipped' | null>(null);
  const [justVoted, setJustVoted] = useState(false);
  const panelRef = useDialogFocus(onClose);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const index = categories.findIndex((category) => category.id === currentId);
  const current = index < 0 ? null : categories[index];
  const done = categories.filter((category) => category.myVote).length;
  const allIn = done === categories.length;
  const { emoji, colour } = sectionLook(section);

  function go(id: string | null, next: typeof visit = null) {
    clearTimeout(timer.current);
    setJustVoted(false);
    setVisit(next);
    setCurrentId(id);
  }
  const following = categories.slice(index + 1).find((category) => visit !== 'skipped' || !category.myVote);
  const forward = () => go(following?.id ?? null, following ? visit : null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; };
  }, []);
  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [currentId]);

  // The next award's photos are fetched early, so they are there when it slides in.
  const nextPhotos = following?.finalists.map(headshotFor).filter(Boolean).join(' ') ?? '';
  useEffect(() => { for (const url of nextPhotos.split(' ').filter(Boolean)) new Image().src = url; }, [nextPhotos]);

  function pick(finalistId: string) {
    if (!current || current.myVote === finalistId || savingIds.includes(current.id)) return;
    const firstTime = !current.myVote;
    clearTimeout(timer.current);
    onVote(current.id, finalistId);
    navigator.vibrate?.(15);
    setJustVoted(true);
    // Only a first vote moves on by itself: someone changing a vote may still be deciding.
    if (firstTime && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) timer.current = setTimeout(visit === 'edit' ? () => go(null) : forward, MOVE_ON_MS);
  }

  return (
    <div className="fixed inset-0 z-50 bg-[color:var(--nx-bg)]" role="dialog" aria-modal="true" aria-labelledby="vote-title">
      <div aria-hidden="true" className="absolute inset-0 transition-[background] duration-500" style={{ background: `radial-gradient(110% 55% at 50% 0%, ${colour}66, transparent 75%)` }} />
      <div ref={panelRef} className="relative h-full max-w-xl mx-auto flex flex-col">
        <div className="px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex gap-[3px]" aria-hidden="true">
            {categories.map((category) => (
              <span key={category.id} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${category.myVote ? 'bg-[color:var(--nx-accent)]' : category.id === currentId ? 'bg-white' : 'bg-white/20'}`} />
            ))}
          </div>
          <div className="flex items-center justify-between min-h-11 mt-1">
            <p className="text-sm text-white/80 min-w-0 truncate"><span aria-hidden="true">{emoji} </span>{section} <span className="tabular-nums">· {current ? `${index + 1} of ${categories.length}` : `${done} of ${categories.length} voted`}</span></p>
            <button type="button" onClick={onClose} aria-label="Close voting" className="text-2xl leading-none text-white/80 min-w-11 min-h-11 -mr-3">&times;</button>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 pb-4 flex flex-col">
          {current ? (
            <div key={current.id} className="nx-vote-in my-auto py-2">
              <h2 id="vote-title" ref={headingRef} tabIndex={-1} className="text-center text-[1.65rem] sm:text-3xl font-bold leading-tight tracking-tight text-balance outline-none">{current.title}</h2>
              <div className="flex flex-wrap justify-center gap-3 mt-5" role="group" aria-label="Finalists">
                {current.finalists.map((finalist) => {
                  const mine = current.myVote === finalist.id;
                  return (
                    <button key={finalist.id} type="button" aria-pressed={mine} onClick={() => pick(finalist.id)}
                      className={`relative w-[calc(50%-0.375rem)] max-w-[13rem] rounded-2xl p-2.5 flex flex-col items-center text-center border-2 transition duration-200 active:scale-95 ${mine ? 'border-[color:var(--nx-accent)] bg-[color:var(--nx-accent-soft)]' : `border-white/10 bg-white/[0.06] hover:border-white/40 ${current.myVote ? 'opacity-55' : ''}`}`}>
                      <span className={`relative block w-[min(100%,16dvh)] aspect-square ${mine && justVoted ? 'nx-vote-pop' : ''}`}>
                        <FinalistAvatar name={finalist.name} photoUrl={finalist.photoUrl} className="absolute inset-0 w-full h-full rounded-xl" />
                        {mine && <span aria-hidden="true" className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-[color:var(--nx-accent)] text-black font-bold grid place-items-center">✓</span>}
                        {mine && justVoted && <Sparks />}
                      </span>
                      <span className="block text-sm font-semibold leading-snug mt-2.5 max-w-full break-words">{finalist.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="nx-vote-in py-2">
              <div className="text-center">
                <p aria-hidden="true" className="text-5xl">{allIn && !next ? '🎉' : emoji}</p>
                <h2 id="vote-title" ref={headingRef} tabIndex={-1} className="text-3xl font-bold tracking-tight outline-none mt-3">{allIn ? (next ? 'This category is done!' : 'All your votes are in!') : done ? `${done} ${done === 1 ? 'vote is' : 'votes are'} in` : 'No votes here yet'}</h2>
                <p className="text-sm text-white/80 mt-2">{savingIds.length ? 'Saving your last vote… ' : done ? 'They are saved already, so there is nothing to submit. ' : ''}Tap any award to {done ? 'change it' : 'vote'} before {formatWhen(closesAt)}.</p>
              </div>
              <ul className="mt-5 rounded-2xl bg-black/30 border border-white/10 divide-y divide-white/10 overflow-hidden">
                {categories.map((category) => {
                  const mine = category.finalists.find((finalist) => finalist.id === category.myVote);
                  return (
                    <li key={category.id}>
                      <button type="button" onClick={() => go(category.id, 'edit')} className="w-full text-left flex items-center gap-3 px-3 py-2.5 min-h-14 hover:bg-white/5">
                        {mine ? <FinalistAvatar name={mine.name} photoUrl={mine.photoUrl} className="w-10 h-10 rounded-lg shrink-0" /> : <span aria-hidden="true" className="w-10 h-10 rounded-lg shrink-0 border border-dashed border-white/40 grid place-items-center text-white/70">?</span>}
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs text-white/70">{category.title}</span>
                          <span className={`block text-sm font-semibold ${mine ? '' : 'text-accent'}`}>{mine?.name ?? 'Skipped. Tap to vote'}</span>
                        </span>
                        <span aria-hidden="true" className="text-white/60">›</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <div className="px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {current ? (
            <>
              <p role="status" className={`text-center text-sm h-6 ${justVoted ? 'text-accent font-semibold' : 'text-white/70'}`}>
                {justVoted ? CHEERS[index % CHEERS.length] : current.myVote ? 'You voted here. Tap another to change it.' : 'Tap your pick. Nobody sees who you vote for.'}
              </p>
              <div className="flex gap-2 mt-2">
                {index > 0 && <button type="button" className="btn-secondary min-h-12 justify-center px-5" onClick={() => go(categories[index - 1].id, visit)}>Back</button>}
                {visit === 'edit' && following && <button type="button" className="btn-secondary min-h-12 flex-1 justify-center px-3" onClick={() => go(null)}>My votes</button>}
                <button type="button" className={`${current.myVote || visit === 'edit' ? 'btn-primary' : 'btn-secondary'} min-h-12 flex-1 justify-center`} onClick={forward}>
                  {visit === 'edit' ? (following ? 'Next' : 'My votes') : !current.myVote ? 'Skip' : following ? 'Next award' : 'See my votes'}
                </button>
              </div>
            </>
          ) : allIn && !next ? (
            <button type="button" className="btn-primary min-h-12 w-full justify-center" onClick={onClose}>Finish</button>
          ) : (
            <div className="flex gap-2">
              <button type="button" className="btn-secondary min-h-12 justify-center px-4 shrink-0" onClick={onClose}>All categories</button>
              {next
                ? <button type="button" className="btn-primary min-h-12 flex-1 min-w-0 justify-center" onClick={onNext}>Next: {next}</button>
                : <button type="button" className="btn-primary min-h-12 flex-1 justify-center" onClick={() => go(nextToVote(categories, null)!.id, 'skipped')}>Vote in the {categories.length - done} left</button>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
