import { useMemo, useState } from 'react';
import { useDialogFocus } from '../../../hooks/useDialogFocus';
import { filterPeople, fitsAudience, matchesName, type PeopleFilter } from '../model/awards';
import type { Classmate, ClassmateOption, StudentAwardCategory } from '../model/types';

const FILTERS: Array<{ id: PeopleFilter; label: string }> = [{ id: 'all', label: 'All' }, { id: 'male', label: 'Male' }, { id: 'female', label: 'Female' }, { id: 'de', label: 'DE' }];

/** Pick a classmate for one category. */
export default function NominateDialog({ category, classmates, meId, busy, filter, onFilter, onPick, onOptOut, onClose }: {
  category: StudentAwardCategory;
  classmates: ClassmateOption[] | null;
  meId: string | null;
  busy: boolean;
  /** Kept by the page, so it stays the same from one category to the next. */
  filter: PeopleFilter;
  onFilter: (filter: PeopleFilter) => void;
  onPick: (person: Classmate | null) => void;
  onOptOut: (optedOut: boolean) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [showUnmarked, setShowUnmarked] = useState(false);
  const panelRef = useDialogFocus(onClose);
  const groups = useMemo(() => filterPeople((classmates ?? []).filter((person) => person.id !== meId), category, filter), [classmates, category, filter, meId]);
  const me = classmates?.find((person) => person.id === meId && fitsAudience(person, category));
  const shown = groups.sure.filter((person) => matchesName(person.name, search));
  const unmarked = groups.unmarked.filter((person) => matchesName(person.name, search));
  // Out of the way until needed: searching always looks through them too.
  const unmarkedOpen = showUnmarked || !!search || !groups.sure.length;
  const limited = category.forGender !== null || category.directEntryOnly;
  const row = (person: Classmate, label = person.name) => (
    <li key={person.id}>
      <button type="button" disabled={busy} aria-pressed={category.nominee?.id === person.id} onClick={() => onPick(person)}
        className={`w-full text-left min-h-11 px-3 py-2 rounded-lg text-sm hover:bg-surface-2 ${category.nominee?.id === person.id ? 'bg-[color:var(--nx-accent-soft)] text-accent font-semibold' : ''}`}>
        {label}
      </button>
    </li>
  );
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:px-4" role="dialog" aria-modal="true" aria-labelledby="nominate-title">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div ref={panelRef} className="relative card-base w-full max-w-md h-[85dvh] sm:h-[70dvh] flex flex-col z-10 !rounded-b-none sm:!rounded-b-xl">
        <div className="p-4 sm:p-5 border-b border-nx">
          <div className="flex items-start justify-between gap-3">
            <h2 id="nominate-title" className="font-semibold leading-snug">{category.title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-muted min-w-11 min-h-11 -mt-2 -mr-2">&times;</button>
          </div>
          {limited && <p className="text-xs text-muted mt-1">For {category.directEntryOnly ? 'DE ' : ''}{category.forGender ? `${category.forGender} ` : ''}students only</p>}
          <label htmlFor="nominee-search" className="sr-only">Search for a classmate</label>
          <input id="nominee-search" type="search" className="input-base mt-3" placeholder="Search for a name" value={search} onChange={(event) => setSearch(event.target.value)} />
          {!category.forGender && (
            <div className="flex gap-1.5 mt-3" role="group" aria-label="Show">
              {FILTERS.filter((item) => item.id !== 'de' || !category.directEntryOnly).map((item) => (
                <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => { onFilter(item.id); setShowUnmarked(false); }}
                  className={`flex-1 min-h-11 px-2 rounded-lg border text-sm ${filter === item.id ? 'border-[color:var(--nx-accent)] text-accent font-semibold' : 'border-nx text-muted'}`}>
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <ul className="flex-1 overflow-y-auto p-2">
          {!classmates ? <li className="p-3 text-sm text-muted">Loading the class list…</li> : (
            <>
              {me && matchesName(`${me.name} me myself`, search) && row(me, `Me (${me.name})`)}
              {shown.map((person) => row(person))}
              {unmarked.length > 0 && (unmarkedOpen ? (
                <>
                  <li className="px-3 pt-3 pb-1 text-xs text-dim">Not marked male or female yet</li>
                  {unmarked.map((person) => row(person))}
                </>
              ) : (
                <li><button type="button" className="w-full text-left min-h-11 px-3 py-2 text-sm text-accent hover:underline" onClick={() => setShowUnmarked(true)}>Can&apos;t find them? Show {unmarked.length} not marked yet</button></li>
              ))}
              {!shown.length && !unmarked.length && search && <li className="p-3 text-sm text-muted">{limited ? 'No one with that name in this group.' : 'No one with that name.'} Try just one part of it.</li>}
            </>
          )}
        </ul>
        <div className="p-3 border-t border-nx flex flex-wrap items-center justify-between gap-2">
          {category.nominee
            ? <button type="button" className="btn-ghost !py-2 text-sm" disabled={busy} onClick={() => onPick(null)}>Clear my pick</button>
            : <span className="text-xs text-dim px-2">Nobody sees who you pick.</span>}
          {category.forMe && (
            <button type="button" className="btn-ghost !py-2 text-sm" disabled={busy} onClick={() => onOptOut(!category.optedOut)}>
              {category.optedOut ? 'Let people nominate me here' : 'Leave me out of this one'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
