import { useState } from 'react';
import axios from 'axios';
import { useToast } from '../../../context/ToastContext';
import { removePhoto, savePhoto } from '../api/awards';
import { matchesName } from '../model/awards';
import { headshotFor } from '../model/builtInHeadshots';
import { prepareHeadshot } from '../model/headshot';
import type { Finalist } from '../model/types';
import FinalistAvatar from './FinalistAvatar';

/** Reps add a headshot for each finalist. It shows in every award that person is up for. */
export default function FinalistPhotos({ finalists, onChanged }: { finalists: Finalist[]; onChanged: () => Promise<unknown> }) {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [savingIds, setSavingIds] = useState<string[]>([]);
  const added = finalists.filter(headshotFor).length;
  // Those missing when the page opened come first; rows then stay put, so each photo appears where it was added.
  const [hadPhoto] = useState(() => new Set(finalists.filter(headshotFor).map((person) => person.id)));
  const rows = finalists.filter((person) => matchesName(person.name, search)).sort((a, b) => Number(hadPhoto.has(a.id)) - Number(hadPhoto.has(b.id)));

  async function change(person: Finalist, work: () => Promise<unknown>) {
    setSavingIds((ids) => [...ids, person.id]);
    try {
      await work();
      await onChanged();
    } catch (caught) {
      toast(`${person.name}: ${(axios.isAxiosError(caught) && (caught.response?.data as { error?: string } | undefined)?.error) || "that didn't save. Please try again."}`, 'error');
    } finally {
      setSavingIds((ids) => ids.filter((id) => id !== person.id));
    }
  }

  async function upload(person: Finalist, file: File | undefined) {
    if (!file) return;
    let photo: File;
    try {
      photo = await prepareHeadshot(file);
    } catch {
      toast("That picture couldn't be opened here. Take a screenshot of it and upload the screenshot.", 'error');
      return;
    }
    await change(person, () => savePhoto(person.id, photo));
  }

  return (
    <section className="card-base p-4 sm:p-5 mb-6" aria-labelledby="photos-heading">
      <details>
        <summary className="cursor-pointer min-h-11 flex flex-wrap items-center justify-between gap-2">
          <h2 id="photos-heading" className="font-semibold">Finalists&apos; headshots</h2>
          <span className={`badge ${added < finalists.length ? 'badge-accent' : 'badge-success'}`}>{added} of {finalists.length} added</span>
        </summary>
        <p className="text-sm text-muted mt-1 max-w-2xl">One photo per person covers every award they are up for. It is cropped around the face for you. Anyone without a photo gets a cartoon avatar.</p>
        <input type="search" aria-label="Search finalists" className="input-base mt-3" placeholder="Search for a name" value={search} onChange={(event) => setSearch(event.target.value)} />
        <ul className="mt-2 max-h-[60dvh] overflow-y-auto divide-y divide-[color:var(--nx-border)]">
          {rows.map((person) => {
            const saving = savingIds.includes(person.id);
            return (
              <li key={person.id} className="py-2 flex items-center gap-3">
                <FinalistAvatar name={person.name} photoUrl={person.photoUrl} className="w-14 h-14 rounded-xl shrink-0" />
                <span className="flex-1 min-w-0 text-sm break-words">{person.name}</span>
                {person.photoUrl && <button type="button" className="text-sm text-muted hover:underline min-h-11 px-1 disabled:opacity-50" disabled={saving} aria-label={`Remove ${person.name}'s photo`} onClick={() => void change(person, () => removePhoto(person.id))}>Remove</button>}
                <label className={`${headshotFor(person) ? 'btn-secondary' : 'btn-primary'} !py-2 min-h-11 text-sm shrink-0 cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[color:var(--nx-accent)] ${saving ? 'opacity-60 pointer-events-none' : ''}`}>
                  {saving ? 'Saving…' : headshotFor(person) ? 'Change' : 'Add photo'}
                  <input type="file" accept="image/*" className="sr-only" disabled={saving} aria-label={`Photo of ${person.name}`} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; void upload(person, file); }} />
                </label>
              </li>
            );
          })}
          {!rows.length && <li className="py-4 text-sm text-muted">No finalist with that name.</li>}
        </ul>
      </details>
    </section>
  );
}
