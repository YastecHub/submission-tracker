import { useCallback, useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import DashboardSectionNav from '../components/DashboardSectionNav';
import ConfirmModal from '../components/ConfirmModal';
import { useToast } from '../context/ToastContext';
import { useRemoteData } from '../hooks/useRemoteData';
import {
  addCategory, approveFinalists, changeTimes, dismissSuggestion, editCategory, getAdminAwards, hideNominee, openNominations, revealAward, setFinalists,
} from '../features/awards/api/awards';
import FinalistPhotos from '../features/awards/components/FinalistPhotos';
import WhoIsWho from '../features/awards/components/WhoIsWho';
import { audienceLabel, bySection, formatWhen, joinNames } from '../features/awards/model/awards';
import type { AdminAwardCategory, AdminAwards, Audience, AwardTimes } from '../features/awards/model/types';

const AUDIENCES: Audience[] = [false, true].flatMap((directEntryOnly) => ([null, 'male', 'female'] as const).map((forGender) => ({ forGender, directEntryOnly })));
const MAX_FINALISTS = 6;
const NOMINEES_AT_FIRST = 6;
const TIMES: Array<{ key: keyof AwardTimes; label: string }> = [
  { key: 'nominationsCloseAt', label: 'Nominations close' },
  { key: 'votingOpensAt', label: 'Voting opens' },
  { key: 'votingClosesAt', label: 'Voting closes' },
];

/** For a datetime-local box, in Lagos time (always UTC+1). */
const toLagosInput = (iso: string) => new Date(new Date(iso).getTime() + 3_600_000).toISOString().slice(0, 16);
const fromLagosInput = (value: string) => new Date(`${value}:00+01:00`).toISOString();

function TimesForm({ awards, busy, onSave }: { awards: AdminAwards; busy: boolean; onSave: (times: Partial<AwardTimes>) => void }) {
  const initial = Object.fromEntries(TIMES.map(({ key }) => [key, toLagosInput(awards[key])])) as Record<keyof AwardTimes, string>;
  const [form, setForm] = useState(initial);
  const signature = TIMES.map(({ key }) => awards[key]).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setForm(initial); }, [signature]);
  const changed = TIMES.filter(({ key }) => form[key] && form[key] !== initial[key]);
  return (
    <form className="mt-4 pt-4 border-t border-nx" onSubmit={(event: FormEvent) => { event.preventDefault(); onSave(Object.fromEntries(changed.map(({ key }) => [key, fromLagosInput(form[key])]))); }}>
      <div className="grid sm:grid-cols-3 gap-3">
        {TIMES.map(({ key, label }) => (
          <div key={key}>
            <label htmlFor={`award-${key}`} className="block text-sm font-medium text-muted mb-1">{label}</label>
            <input id={`award-${key}`} type="datetime-local" required className="input-base [color-scheme:dark]" value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
          </div>
        ))}
      </div>
      {changed.length > 0 && <button type="submit" className="btn-secondary mt-3 !py-2 text-sm" disabled={busy}>Save times</button>}
    </form>
  );
}

type Run = (work: () => Promise<AdminAwards>, done?: string) => Promise<void>;

function CategoryCard({ category, awards, busy, run }: { category: AdminAwardCategory; awards: AdminAwards; busy: boolean; run: Run }) {
  const [showAll, setShowAll] = useState(false);
  const { stage } = awards;
  const picking = stage === 'shortlist';
  const beforeVoting = stage === 'nominations' || stage === 'setup' || picking;
  const nominees = showAll ? category.nominees : category.nominees.filter((nominee, index) => index < NOMINEES_AT_FIRST || category.finalistIds.includes(nominee.nomineeId));
  const toggle = (id: string) => {
    const next = category.finalistIds.includes(id) ? category.finalistIds.filter((item) => item !== id) : [...category.finalistIds, id];
    void run(() => setFinalists(category.id, next));
  };
  return (
    <li className={`card-base p-4 ${category.isHidden ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-sm sm:text-base">{category.title}</h3>
        {beforeVoting && (
          <button type="button" className="text-xs text-muted hover:underline shrink-0 min-h-8" disabled={busy} onClick={() => void run(() => editCategory(category.id, { isHidden: !category.isHidden }))}>
            {category.isHidden ? 'Bring back' : 'Remove category'}
          </button>
        )}
      </div>
      {!category.isHidden && beforeVoting && (
        <label className="flex items-center gap-2 text-xs text-dim mt-1">
          For
          <select className="bg-surface-2 border border-nx rounded-md px-2 min-h-8 text-xs text-muted" disabled={busy} value={audienceLabel(category)}
            onChange={(event) => { const audience = AUDIENCES.find((item) => audienceLabel(item) === event.target.value); if (audience) void run(() => editCategory(category.id, audience)); }}>
            {AUDIENCES.map((audience) => <option key={audienceLabel(audience)}>{audienceLabel(audience)}</option>)}
          </select>
        </label>
      )}
      {category.isHidden ? <p className="text-sm text-dim mt-1">Removed. Students don&apos;t see it.</p> : stage === 'results' ? (
        category.winners
          ? <p className="text-accent font-semibold mt-1">{category.winners.length ? joinNames(category.winners) : 'No votes, so no winner'}</p>
          : <button type="button" className="btn-primary !py-2 text-sm mt-3" disabled={busy} onClick={() => void run(() => revealAward(category.id))}>Reveal winner</button>
      ) : null}
      {!category.isHidden && !category.winners && (category.nominees.length === 0
        ? <p className="text-sm text-dim mt-1">No nominations yet.</p>
        : (
          <ul className="mt-2 divide-y divide-[color:var(--nx-border)]">
            {nominees.map((nominee) => {
              const finalist = category.finalistIds.includes(nominee.nomineeId);
              return (
                <li key={nominee.nomineeId} className="flex items-center gap-3 min-h-11 text-sm">
                  {picking && !nominee.hidden ? (
                    <label className="flex items-center gap-3 flex-1 min-w-0 min-h-11 cursor-pointer">
                      <input type="checkbox" className="accent-[color:var(--nx-accent)]" checked={finalist} disabled={busy || (!finalist && category.finalistIds.length >= MAX_FINALISTS)} onChange={() => toggle(nominee.nomineeId)} />
                      <span className="min-w-0 break-words">{nominee.name}</span>
                    </label>
                  ) : (
                    <span className={`flex-1 min-w-0 break-words ${nominee.hidden ? 'line-through text-dim' : ''}`}>
                      {nominee.name}{!picking && stage !== 'nominations' && finalist && <span className="badge badge-accent ml-2">Finalist</span>}
                    </span>
                  )}
                  <span className="text-dim tabular-nums shrink-0">{nominee.count}</span>
                  <button type="button" className="text-xs text-muted hover:underline shrink-0 min-h-11 px-1" disabled={busy} aria-label={`${nominee.hidden ? 'Show' : 'Hide'} ${nominee.name}`}
                    onClick={() => void run(() => hideNominee(category.id, nominee.nomineeId, !nominee.hidden))}>
                    {nominee.hidden ? 'Show' : 'Hide'}
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
      {!category.isHidden && !category.winners && category.nominees.length > nominees.length && (
        <button type="button" className="text-sm text-accent hover:underline min-h-11" onClick={() => setShowAll(true)}>Show all {category.nominees.length}</button>
      )}
    </li>
  );
}

/** Class reps run the awards here: open nominations, check the finalists, reveal the winners. */
export default function AwardsAdminPage() {
  const { toast } = useToast();
  const load = useCallback((signal: AbortSignal) => getAdminAwards(signal), []);
  const { data: awards, loading, error, refresh } = useRemoteData(load, 30_000);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<'open' | 'approve' | 'reveal' | null>(null);
  const [draft, setDraft] = useState<{ title: string; section: string; suggestionId?: string }>({ title: '', section: '' });

  const run: Run = async (work, done) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
      if (done) toast(done, 'success');
    } catch (caught) {
      toast((axios.isAxiosError(caught) && (caught.response?.data as { error?: string } | undefined)?.error) || "That didn't save. Please try again.", 'error');
    }
    await refresh(true);
    setBusy(false);
  };

  const sections = awards ? [...new Set(awards.categories.map((category) => category.section))] : [];
  const live = awards?.categories.filter((category) => !category.isHidden) ?? [];
  const empty = live.filter((category) => category.finalistIds.length === 0).length;
  const lateApproval = awards?.stage === 'shortlist' && !awards.finalistsApproved && new Date(awards.votingOpensAt) <= new Date();

  const status = awards && {
    setup: { title: 'Not open yet', text: `Students can't see the awards until you open nominations. They will close ${formatWhen(awards.nominationsCloseAt)}.` },
    nominations: { title: 'Nominations are open', text: `${awards.nominators} ${awards.nominators === 1 ? 'student has' : 'students have'} nominated so far. Closes ${formatWhen(awards.nominationsCloseAt)}.` },
    shortlist: awards.finalistsApproved
      ? { title: 'Finalists approved', text: `Voting opens by itself ${formatWhen(awards.votingOpensAt)}. You can still change finalists until then.` }
      : { title: 'Check the finalists', text: `The four most nominated are ticked in each category. Mark anyone left as male or female below, change any finalists you like, then approve. Voting can't open until you do${lateApproval ? ', and its opening time has passed.' : '.'}` },
    voting: { title: 'Voting is open', text: `${awards.voters} ${awards.voters === 1 ? 'student has' : 'students have'} voted. Closes ${formatWhen(awards.votingClosesAt)}. Results stay hidden from everyone, reps included.` },
    results: { title: 'Awards night', text: 'Reveal winners one at a time, or all together. They appear on every phone straight away.' },
  }[awards.stage];

  return (
    <div className="page-base">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-semibold tracking-tight mb-7">Class awards</h1>
        <DashboardSectionNav active="awards" />
        {error && !awards ? (
          <div role="alert" className="alert-danger">The awards could not be loaded. <button type="button" className="underline font-semibold" onClick={() => void refresh()}>Try again</button></div>
        ) : loading && !awards ? <div className="card-base h-48 animate-pulse" /> : awards && status && (
          <>
            <section className="card-base p-4 sm:p-5 mb-6" aria-labelledby="award-status">
              <h2 id="award-status" className="text-lg font-semibold">{status.title}</h2>
              <p className="text-sm text-muted mt-1 max-w-2xl">{status.text}</p>
              {awards.stage === 'setup' && <button type="button" className="btn-primary mt-4" disabled={busy} onClick={() => setConfirm('open')}>Open nominations</button>}
              {awards.stage === 'shortlist' && !awards.finalistsApproved && <button type="button" className="btn-primary mt-4" disabled={busy} onClick={() => setConfirm('approve')}>Approve finalists</button>}
              {awards.stage === 'results' && live.some((category) => !category.winners) && <button type="button" className="btn-secondary mt-4" disabled={busy} onClick={() => setConfirm('reveal')}>Reveal all remaining</button>}
              <TimesForm awards={awards} busy={busy} onSave={(times) => void run(() => changeTimes(times), 'Times saved.')} />
            </section>

            {(awards.stage === 'shortlist' || awards.stage === 'voting') && !!awards.finalists?.length && <FinalistPhotos finalists={awards.finalists} onChanged={() => refresh(true)} />}

            {awards.stage !== 'voting' && awards.stage !== 'results' && <WhoIsWho onDone={() => void refresh(true)} />}

            {(awards.stage === 'setup' || awards.stage === 'nominations') && (
              <section className="card-base p-4 sm:p-5 mb-6" aria-labelledby="award-ideas">
                <h2 id="award-ideas" className="font-semibold">Add a category</h2>
                <form className="grid sm:grid-cols-[2fr_1fr_auto] gap-2 mt-3" onSubmit={(event) => {
                  event.preventDefault();
                  void run(async () => { const result = await addCategory({ ...draft, section: draft.section || sections[0] }); setDraft({ title: '', section: draft.section }); return result; }, 'Category added.');
                }}>
                  <input aria-label="Category title" required maxLength={120} className="input-base" placeholder="e.g. Best Laugh" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
                  <select aria-label="Section" className="input-base" value={draft.section || sections[0]} onChange={(event) => setDraft({ ...draft, section: event.target.value })}>
                    {sections.map((section) => <option key={section}>{section}</option>)}
                  </select>
                  <button type="submit" className="btn-secondary justify-center" disabled={busy || !draft.title.trim()}>Add</button>
                </form>
                {awards.suggestions.length > 0 && (
                  <>
                    <h3 className="text-sm font-semibold text-muted mt-5">Ideas from students</h3>
                    <ul className="divide-y divide-[color:var(--nx-border)] mt-1">
                      {awards.suggestions.map((suggestion) => (
                        <li key={suggestion.id} className="flex items-center gap-3 min-h-11 text-sm">
                          <span className="flex-1 min-w-0 break-words">{suggestion.text}</span>
                          <button type="button" className="text-accent hover:underline min-h-11" onClick={() => setDraft({ ...draft, title: suggestion.text, suggestionId: suggestion.id })}>Use</button>
                          <button type="button" className="text-muted hover:underline min-h-11" disabled={busy} onClick={() => void run(() => dismissSuggestion(suggestion.id))}>Dismiss</button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>
            )}

            <div className="space-y-7">
              {bySection(awards.categories).map(({ section, items }) => (
                <section key={section} aria-label={section}>
                  <h2 className="text-base font-semibold mb-2">{section}</h2>
                  <ul className="grid md:grid-cols-2 gap-3 items-start">
                    {items.map((category) => <CategoryCard key={category.id} category={category} awards={awards} busy={busy} run={run} />)}
                  </ul>
                </section>
              ))}
            </div>
          </>
        )}
      </main>
      {awards && confirm === 'open' && (
        <ConfirmModal variant="warning" title="Open nominations?" message={`Everyone with notifications on gets one now, and the awards appear in the student app. Nominations close ${formatWhen(awards.nominationsCloseAt)}.`}
          confirmLabel="Open nominations" loading={busy} onConfirm={() => void run(openNominations, 'Nominations are open!').then(() => setConfirm(null))} onCancel={() => setConfirm(null)} />
      )}
      {awards && confirm === 'approve' && (
        <ConfirmModal variant="warning" title="Approve the finalists?" message={`${lateApproval ? 'Voting opens straight away.' : `Voting will open ${formatWhen(awards.votingOpensAt)}.`}${empty ? ` ${empty} ${empty === 1 ? 'category has' : 'categories have'} no finalists and will be left out.` : ''} Nominations can't be reopened after this.`}
          confirmLabel="Approve" loading={busy} onConfirm={() => void run(approveFinalists, 'Finalists approved.').then(() => setConfirm(null))} onCancel={() => setConfirm(null)} />
      )}
      {confirm === 'reveal' && (
        <ConfirmModal variant="warning" title="Reveal every remaining winner?" message="They all appear on everyone's phone at once. This can't be undone."
          confirmLabel="Reveal all" loading={busy} onConfirm={() => void run(() => revealAward(), 'All winners revealed!').then(() => setConfirm(null))} onCancel={() => setConfirm(null)} />
      )}
    </div>
  );
}
