import { useCallback, useState, type FormEvent } from 'react';
import axios from 'axios';
import { useSearchParams } from 'react-router-dom';
import { useStudentAuth } from '../context/StudentAuthContext';
import { useToast } from '../context/ToastContext';
import { useRemoteData } from '../hooks/useRemoteData';
import { getClassmates, saveMyGender, saveNomination, saveOptOut, saveVote, suggestCategory } from '../features/awards/api/awards';
import FinalistAvatar from '../features/awards/components/FinalistAvatar';
import NominateDialog from '../features/awards/components/NominateDialog';
import VotingFlow from '../features/awards/components/VotingFlow';
import WinnerCardDialog from '../features/awards/components/WinnerCardDialog';
import { useStudentAwards } from '../features/awards/hooks/useStudentAwards';
import { bySection, formatWhen, joinNames, nextSection, progress, sectionLook, type PeopleFilter } from '../features/awards/model/awards';
import type { ClassmateOption, Finalist, StudentAwardCategory, StudentAwards } from '../features/awards/model/types';

const HEADLINE: Record<StudentAwards['stage'], (awards: StudentAwards) => string> = {
  setup: () => 'The awards are coming soon.',
  nominations: (awards) => `Pick a name for any category you like, yourself included. Nominations close ${formatWhen(awards.nominationsCloseAt)}.`,
  shortlist: (awards) => `Nominations are closed and the finalists are being picked. Voting opens ${formatWhen(awards.votingOpensAt)}.`,
  voting: (awards) => `Voting closes ${formatWhen(awards.votingClosesAt)}.`,
  results: () => 'Voting is closed. Winners appear here as they are revealed.',
};

/** The winners with their photos, which come with the finalists. */
const winnersOf = (category: StudentAwardCategory): Finalist[] => (category.winners ?? []).map((name) => category.finalists.find((finalist) => finalist.name === name) ?? { id: name, name });

function errorText(error: unknown): string {
  return (axios.isAxiosError(error) && (error.response?.data as { error?: string } | undefined)?.error) || "That didn't save. Check your connection and try again.";
}

export default function StudentAwardsPage() {
  const { token } = useStudentAuth();
  return token ? <Awards token={token} /> : null;
}

function Awards({ token }: { token: string }) {
  const { toast } = useToast();
  const { data: saved, loading, error, refresh } = useStudentAwards(token);
  const loadClassmates = useCallback((signal: AbortSignal) => getClassmates(token, signal), [token]);
  const classmates = useRemoteData<ClassmateOption[]>(loadClassmates, 0, saved?.stage === 'nominations');
  const [openId, setOpenId] = useState<string | null>(null);
  const [cardFor, setCardFor] = useState<{ category: StudentAwardCategory; winner: Finalist } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [idea, setIdea] = useState('');
  const [filter, setFilter] = useState<PeopleFilter>('all');
  // Votes show at once and save on their own, so a slow network never drops a quick tap.
  const [myVotes, setMyVotes] = useState<Record<string, string>>({});
  const [savingVotes, setSavingVotes] = useState<string[]>([]);
  const [sendingIdea, setSendingIdea] = useState(false);
  // In the address, so the phone's back button leaves voting instead of the awards.
  const [params, setParams] = useSearchParams();

  async function save(categoryId: string, work: () => Promise<unknown>, done?: string) {
    if (busyId) return;
    setBusyId(categoryId);
    try {
      await work();
      await refresh(true);
      if (done) toast(done, 'success');
      setOpenId(null);
    } catch (caught) {
      toast(errorText(caught), 'error');
      void refresh(true);
    } finally {
      setBusyId(null);
    }
  }

  async function castVote(categoryId: string, finalistId: string) {
    const before = myVotes[categoryId];
    setMyVotes((votes) => ({ ...votes, [categoryId]: finalistId }));
    setSavingVotes((ids) => [...ids, categoryId]);
    try {
      await saveVote(token, categoryId, finalistId);
    } catch (caught) {
      setMyVotes(({ [categoryId]: _failed, ...rest }) => (before ? { ...rest, [categoryId]: before } : rest));
      // They may be on the next category by now, so say which one.
      toast(`${saved?.categories.find((category) => category.id === categoryId)?.title ?? 'Your vote'}: ${errorText(caught)}`, 'error');
      void refresh(true);
    } finally {
      setSavingVotes((ids) => ids.filter((id) => id !== categoryId));
    }
  }

  async function sendIdea(event: FormEvent) {
    event.preventDefault();
    if (!idea.trim() || sendingIdea) return;
    setSendingIdea(true);
    try {
      await suggestCategory(token, idea);
      setIdea('');
      toast('Sent to the class reps. Thank you!', 'success');
    } catch (caught) {
      toast(errorText(caught), 'error');
    } finally {
      setSendingIdea(false);
    }
  }

  const data = saved && {
    ...saved,
    // A finalist removed since is ignored, so the category shows as not voted.
    categories: saved.categories.map((category) => {
      const vote = myVotes[category.id];
      return vote && category.finalists.some((finalist) => finalist.id === vote) ? { ...category, myVote: vote } : category;
    }),
  };
  const stage = data?.stage;
  const counts = data ? progress(data) : null;
  const shown = data?.categories.filter((category) => stage !== 'voting' || category.finalists.length > 0) ?? [];
  const votingSection = stage === 'voting' ? bySection(shown).find((group) => group.section === params.get('vote')) : undefined;
  const next = votingSection ? nextSection(shown, votingSection.section) : null;
  const openCategory = stage === 'nominations' ? data?.categories.find((category) => category.id === openId) : undefined;

  function body(category: StudentAwardCategory) {
    if (stage === 'nominations') {
      return (
        <button type="button" onClick={() => { setOpenId(category.id); void classmates.refresh(true); }} className="w-full text-left px-4 py-3 min-h-14 flex items-center justify-between gap-3 hover:bg-surface-2">
          <span className="min-w-0">
            <span className="block text-sm font-medium">{category.title}</span>
            <span className={`block text-sm mt-0.5 ${category.nominee ? 'text-accent' : 'text-dim'}`}>{category.nominee?.name ?? (category.pickAgain ? "Your earlier pick isn't in this group. Tap to choose again" : 'Tap to nominate')}</span>
            {category.optedOut && <span className="block text-xs text-dim mt-0.5">You are left out of this one</span>}
          </span>
          <span aria-hidden="true" className={category.nominee ? 'text-success' : 'text-dim'}>{category.nominee ? '✓' : '›'}</span>
        </button>
      );
    }
    if (stage === 'results') {
      return (
        <div className="px-4 py-3 min-h-14 flex items-center gap-3">
          {winnersOf(category).length > 0 && (
            <span className="flex shrink-0 -space-x-6">
              {winnersOf(category).map((winner) => <FinalistAvatar key={winner.id} name={winner.name} photoUrl={winner.photoUrl} className="w-14 h-14 rounded-full border-2 border-[color:var(--nx-accent)]" />)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{category.title}</p>
            <p className={`mt-0.5 ${category.winners?.length ? 'text-base sm:text-lg leading-snug font-semibold text-accent' : 'text-sm text-dim'}`}>
              {category.winners === null ? 'Not revealed yet' : category.winners.length ? joinNames(category.winners) : 'No winner this time'}
            </p>
          </div>
          <span className="flex flex-col gap-1.5 shrink-0">
            {winnersOf(category).map((winner, _index, all) => (
              <button key={winner.id} type="button" className="btn-secondary !py-2 text-sm justify-center" onClick={() => setCardFor({ category, winner })}>
                {all.length > 1 ? `${winner.name.split(' ')[0]}'s card` : 'See card'}
              </button>
            ))}
          </span>
        </div>
      );
    }
    // Between nominations and voting, students can still quietly step out.
    return (
      <div className="px-4 py-3 min-h-14 flex items-center justify-between gap-3">
        <p className="text-sm font-medium min-w-0">{category.title}</p>
        {category.forMe && (
          <button type="button" className="btn-ghost !py-2 text-xs shrink-0" disabled={busyId === category.id}
            onClick={() => void save(category.id, () => saveOptOut(token, category.id, !category.optedOut))}>
            {category.optedOut ? 'Left out. Undo' : 'Leave me out'}
          </button>
        )}
      </div>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight"><span aria-hidden="true">🏆 </span>Class Nexium End of Year Award</h1>
      {data && <p className="text-sm text-muted mt-2 max-w-xl">{HEADLINE[data.stage](data)}</p>}

      {error && !data ? (
        <div role="alert" className="alert-danger mt-6">The awards could not be loaded. <button type="button" className="underline font-semibold" onClick={() => void refresh()}>Try again</button></div>
      ) : loading && !data ? (
        <div className="card-base h-64 mt-6 animate-pulse" aria-label="Loading the awards" />
      ) : data && stage !== 'setup' && (
        <>
          {data.myGender === null && (stage === 'nominations' || stage === 'shortlist') && (
            <section className="card-base p-4 mt-5 border-[color:var(--nx-accent)]" aria-labelledby="my-gender">
              <h2 id="my-gender" className="font-semibold">Are you male or female?</h2>
              <p className="text-sm text-muted mt-1">Just once. It puts your name in the right awards and keeps everyone&apos;s lists short.</p>
              <div className="grid grid-cols-2 gap-2 mt-3">
                {(['male', 'female'] as const).map((gender) => (
                  <button key={gender} type="button" className="btn-secondary justify-center" disabled={busyId !== null}
                    onClick={() => void save('my-gender', () => saveMyGender(token, gender), 'Thank you! Tapped the wrong one? Tell a class rep.')}>
                    {gender === 'male' ? 'Male' : 'Female'}
                  </button>
                ))}
              </div>
            </section>
          )}
          {counts && stage === 'nominations' && (
            <div className="mt-5 sticky top-16 z-20 bg-[color:var(--nx-bg)] py-2">
              <p className="text-sm font-medium">{counts.done} of {counts.total} filled <span className="text-dim font-normal">· saved as you go, skip any you like</span></p>
              <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden mt-2" aria-hidden="true">
                <div className="h-full bg-[color:var(--nx-accent)] transition-[width]" style={{ width: `${counts.total ? (counts.done / counts.total) * 100 : 0}%` }} />
              </div>
            </div>
          )}
          {stage === 'voting' && counts && (!counts.total ? <p className="card-base p-5 mt-6 text-sm text-muted">There are no finalists to vote for.</p> : (
            <section className="mt-5" aria-labelledby="vote-intro">
              <h2 id="vote-intro" className="text-xl font-semibold tracking-tight">{counts.done === counts.total ? 'All your votes are in 🎉' : counts.done ? 'Where to next?' : 'Who takes it home? Pick a category'}</h2>
              <p className="text-sm text-muted mt-1">{counts.done === counts.total ? 'Open any category to see or change your votes.' : `${counts.done} of ${counts.total} voted. Nobody sees who you vote for.`}</p>
              <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden mt-3" aria-hidden="true">
                <div className="h-full bg-[color:var(--nx-accent)] transition-[width]" style={{ width: `${(counts.done / counts.total) * 100}%` }} />
              </div>
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
                {bySection(shown).map(({ section, items }) => {
                  const voted = items.filter((category) => category.myVote).length;
                  const { emoji, colour } = sectionLook(section);
                  return (
                    <li key={section} className="flex">
                      <button type="button" onClick={() => setParams({ vote: section })}
                        className={`w-full rounded-2xl p-2.5 pb-3 flex flex-col text-center border-2 transition duration-200 active:scale-95 ${voted === items.length ? 'border-[color:var(--nx-accent)]' : 'border-nx hover:border-[color:var(--nx-border-hover)]'} bg-surface`}>
                        <span aria-hidden="true" className="relative w-full h-24 sm:h-28 rounded-xl grid place-items-center text-5xl" style={{ background: `linear-gradient(135deg, ${colour}, ${colour}55)` }}>
                          {emoji}
                          {voted === items.length && <span className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-[color:var(--nx-accent)] text-black text-base font-bold grid place-items-center">✓</span>}
                        </span>
                        <span className="w-full text-sm font-semibold leading-snug mt-2.5 break-words">{section}</span>
                        <span className={`w-full text-xs mt-1 ${voted ? 'text-accent' : 'text-muted'}`}>{voted === items.length ? 'Done' : voted ? `${voted} of ${items.length} voted` : `${items.length} ${items.length === 1 ? 'award' : 'awards'}`}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {stage !== 'voting' && <div className="space-y-7 mt-5">
            {bySection(shown).map(({ section, items }) => (
              <section key={section} aria-label={section}>
                <h2 className="text-base font-semibold mb-2">{section}</h2>
                <ul className="card-base divide-y divide-[color:var(--nx-border)] overflow-hidden">
                  {items.map((category) => <li key={category.id}>{body(category)}</li>)}
                </ul>
              </section>
            ))}
          </div>}
          {stage === 'nominations' && (
            <form onSubmit={sendIdea} className="card-base p-4 sm:p-5 mt-8">
              <label htmlFor="award-idea" className="font-semibold">Suggest a category</label>
              <p className="text-sm text-muted mt-1">The class reps will see your idea, not your name.</p>
              <div className="flex flex-col sm:flex-row gap-2 mt-3">
                <input id="award-idea" className="input-base flex-1" maxLength={120} placeholder="e.g. Best Laugh" value={idea} onChange={(event) => setIdea(event.target.value)} />
                <button type="submit" className="btn-secondary justify-center" disabled={sendingIdea || !idea.trim()}>{sendingIdea ? 'Sending…' : 'Send idea'}</button>
              </div>
            </form>
          )}
          <p className="text-xs text-dim mt-6">It&apos;s all cruise, there&apos;s no actual award 😂 Keep it playful and respectful.</p>
        </>
      )}

      {data && votingSection && (
        <VotingFlow key={votingSection.section} section={votingSection.section} categories={votingSection.items} next={next} closesAt={data.votingClosesAt} savingIds={savingVotes} onVote={(categoryId, finalistId) => void castVote(categoryId, finalistId)} 
          onNext={() => next && setParams({ vote: next }, { replace: true })} onClose={() => setParams({}, { replace: true })} />
      )}

      {cardFor && <WinnerCardDialog section={cardFor.category.section} title={cardFor.category.title} winner={cardFor.winner} onClose={() => setCardFor(null)} />}

      {openCategory && (
        <NominateDialog
          category={openCategory}
          classmates={classmates.data}
          meId={data?.meId ?? null}
          busy={busyId !== null}
          filter={filter}
          onFilter={setFilter}
          onClose={() => setOpenId(null)}
          onPick={(person) => void save(openCategory.id, () => saveNomination(token, openCategory.id, person?.id ?? null))}
          onOptOut={(optedOut) => void save(openCategory.id, () => saveOptOut(token, openCategory.id, optedOut), optedOut ? 'Done. Nominations for you here will not count.' : 'Done. People can nominate you here.')}
        />
      )}
    </main>
  );
}
