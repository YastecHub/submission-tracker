import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../../context/ToastContext';
import { useRemoteData } from '../../../hooks/useRemoteData';
import { getPeople, markPerson } from '../api/awards';
import { matchesName } from '../model/awards';
import type { AdminPerson, Gender } from '../model/types';

type Filter = 'unset' | 'male' | 'female' | 'de' | 'all';
const FILTERS: Array<{ id: Filter; label: string; match: (person: AdminPerson) => boolean }> = [
  { id: 'unset', label: 'Not marked', match: (person) => !person.gender },
  { id: 'male', label: 'Male', match: (person) => person.gender === 'male' },
  { id: 'female', label: 'Female', match: (person) => person.gender === 'female' },
  { id: 'de', label: 'DE', match: (person) => person.isDirectEntry },
  { id: 'all', label: 'All', match: () => true },
];

/** Reps mark who is male, female and DE, so those awards only offer the right people. */
export default function WhoIsWho({ onDone }: { onDone: () => void }) {
  const { toast } = useToast();
  const load = useCallback((signal: AbortSignal) => getPeople(signal), []);
  const { data, error, refresh } = useRemoteData(load);
  const [people, setPeople] = useState<AdminPerson[]>([]);
  const [filter, setFilter] = useState<Filter>('unset');
  const [search, setSearch] = useState('');
  // The rows stay put while tapping; they are only re-sorted when the filter changes.
  const [rowIds, setRowIds] = useState<string[]>([]);

  const show = useCallback((next: Filter, from: AdminPerson[]) => {
    setFilter(next);
    setRowIds(from.filter(FILTERS.find((item) => item.id === next)!.match).map((person) => person.id));
  }, []);
  useEffect(() => { if (data) { setPeople(data); show('unset', data); } }, [data, show]);

  async function mark(person: AdminPerson, change: { gender?: Gender | null; isDirectEntry?: boolean }) {
    const apply = (values: Partial<AdminPerson>) => setPeople((list) => list.map((item) => (item.id === person.id ? { ...item, ...values } : item)));
    apply(change);
    try {
      await markPerson(person.id, change);
    } catch {
      apply({ gender: person.gender, isDirectEntry: person.isDirectEntry });
      toast(`${person.name} was not saved. Try again.`, 'error');
    }
  }

  const rows = useMemo(() => {
    const byId = new Map(people.map((person) => [person.id, person]));
    return rowIds.map((id) => byId.get(id)).filter((person): person is AdminPerson => !!person && matchesName(`${person.name} ${person.matricNumber}`, search));
  }, [people, rowIds, search]);
  const left = people.filter((person) => !person.gender).length;

  return (
    <section className="card-base p-4 sm:p-5 mb-6" aria-labelledby="who-heading">
      <details onToggle={(event) => { if (!(event.target as HTMLDetailsElement).open) onDone(); }}>
        <summary className="cursor-pointer min-h-11 flex flex-wrap items-center justify-between gap-2">
          <h2 id="who-heading" className="font-semibold">Mark who is male, female and DE</h2>
          {data && <span className={`badge ${left ? 'badge-accent' : 'badge-success'}`}>{left ? `${left} not marked` : 'All marked'}</span>}
        </summary>
        <p className="text-sm text-muted mt-1 max-w-2xl">Students are asked to mark themselves when they open the awards. Fill in or correct anyone here. Anyone not marked shows in both the male and the female lists.</p>
        {error ? (
          <p role="alert" className="text-sm text-danger mt-3">The class list could not be loaded. <button type="button" className="underline font-semibold" onClick={() => void refresh()}>Try again</button></p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mt-4" role="group" aria-label="Show">
              {FILTERS.map((item) => (
                <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => show(item.id, people)}
                  className={`min-h-11 px-3 rounded-lg border text-sm ${filter === item.id ? 'border-[color:var(--nx-accent)] text-accent' : 'border-nx text-muted'}`}>
                  {item.label} ({people.filter(item.match).length})
                </button>
              ))}
            </div>
            <input type="search" aria-label="Search the class list" className="input-base mt-3" placeholder="Search name or matric number" value={search} onChange={(event) => setSearch(event.target.value)} />
            <ul className="mt-2 max-h-[60dvh] overflow-y-auto divide-y divide-[color:var(--nx-border)]">
              {rows.map((person) => (
                <li key={person.id} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="flex-1 min-w-[10rem]">
                    <span className="block text-sm break-words">{person.name}</span>
                    <span className="block text-xs text-dim">{person.matricNumber.startsWith('JUPEB-') ? 'JUPEB' : person.matricNumber}{!person.inClassList && ' · not in the class list file'}</span>
                  </span>
                  <span className="flex gap-1.5" role="group" aria-label={person.name}>
                    {(['male', 'female'] as const).map((gender) => (
                      <button key={gender} type="button" aria-pressed={person.gender === gender} onClick={() => void mark(person, { gender: person.gender === gender ? null : gender })}
                        className={`min-h-11 px-3 rounded-lg border text-sm ${person.gender === gender ? 'bg-[color:var(--nx-accent)] border-[color:var(--nx-accent)] text-black font-semibold' : 'border-nx text-muted'}`}>
                        {gender === 'male' ? 'Male' : 'Female'}
                      </button>
                    ))}
                    <button type="button" aria-pressed={person.isDirectEntry} onClick={() => void mark(person, { isDirectEntry: !person.isDirectEntry })}
                      className={`min-h-11 px-3 rounded-lg border text-sm ${person.isDirectEntry ? 'border-[color:var(--nx-accent)] text-accent font-semibold' : 'border-nx text-dim'}`}>
                      DE
                    </button>
                  </span>
                </li>
              ))}
              {data && !rows.length && <li className="py-4 text-sm text-muted">{search ? 'No one with that name here.' : 'Nobody here.'}</li>}
            </ul>
          </>
        )}
      </details>
    </section>
  );
}
