import type { LedgerCategory } from '../../../types';

function naira(amount: string): string {
  return Number(amount).toLocaleString('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

/** What is left in each category. With onSelect, choosing one filters the list below. */
export default function CategoryBalances({ categories, selected = '', onSelect }: {
  categories: LedgerCategory[];
  selected?: string;
  onSelect?: (name: string) => void;
}) {
  if (!categories.length) return null;
  const content = (category: LedgerCategory) => {
    const negative = Number(category.balance) < 0;
    return (
      <>
        <span className="block text-sm font-medium break-words">{category.name}</span>
        <span className={`block text-lg font-semibold mt-1 break-words ${negative ? 'text-danger' : ''}`}>{naira(category.balance)}</span>
        <span className="block text-xs text-dim mt-1">In {naira(category.moneyIn)} · Out {naira(category.moneyOut)}</span>
      </>
    );
  };
  return (
    <section aria-labelledby="category-balances" className="mb-5">
      <h2 id="category-balances" className="text-base font-semibold mb-2">Money by category</h2>
      <ul className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
        {categories.map((category) => (
          <li key={category.name}>
            {onSelect ? (
              <button
                type="button"
                aria-pressed={selected === category.name}
                onClick={() => onSelect(selected === category.name ? '' : category.name)}
                className={`card-interactive w-full h-full p-3 sm:p-4 text-left ${selected === category.name ? '!border-[color:var(--nx-accent)]' : ''}`}
              >
                {content(category)}
              </button>
            ) : (
              <div className="card-base h-full p-3 sm:p-4">{content(category)}</div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
