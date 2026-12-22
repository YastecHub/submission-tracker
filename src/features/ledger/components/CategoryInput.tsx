import { useId } from 'react';
import { useLedgerCategories } from '../hooks/useLedgerCategories';
import { categoryNames } from '../model/categories';
import type { LedgerCategory } from '../../../types';

/** Type a category or pick one already in use. */
export default function CategoryInput({ id, value, onChange, categories }: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** Pass these when they are already loaded. */
  categories?: LedgerCategory[];
}) {
  const listId = useId();
  const loaded = useLedgerCategories(!categories);
  return (
    <>
      <input id={id} type="text" required maxLength={50} list={listId} value={value} onChange={(e) => onChange(e.target.value)} className="input-base" placeholder="e.g. Dues" />
      <datalist id={listId}>
        {categoryNames(categories ?? loaded.data ?? []).map((name) => <option key={name} value={name} />)}
      </datalist>
    </>
  );
}
