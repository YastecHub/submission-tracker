import type { LedgerCategory, PaymentEvent, Transaction } from '../../../types';

/** Old entries recorded without a category are shown under this name. */
export const UNCATEGORISED = 'Uncategorised';
const SUGGESTIONS = ['Dues', 'Picnic', 'Handouts', 'Events', 'Welfare'];

const same = (a: string | null | undefined, b: string | null | undefined) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

/** Names to offer when choosing where money goes: the ones in use, then a few common ones. */
export function categoryNames(categories: LedgerCategory[]): string[] {
  const used = categories.map((category) => category.name).filter((name) => name !== UNCATEGORISED);
  return [...used, ...SUGGESTIONS.filter((name) => !used.some((other) => same(other, name)))];
}

export interface MoneySource {
  name: string;
  available: number;
}

/**
 * Categories money can be taken from, with what is left in each. When editing money out, its
 * own amount counts as available, and its category stays in the list even if it is empty.
 */
export function moneySources(categories: LedgerCategory[], editing: Transaction | null): MoneySource[] {
  const own = editing?.type === 'debit' ? editing : null;
  return categories
    .filter((category) => category.name !== UNCATEGORISED)
    .map((category) => ({
      name: category.name,
      available: Math.round((Number(category.balance) + (own && same(own.category, category.name) ? Number(own.amount) : 0)) * 100) / 100,
    }))
    .filter((source) => source.available > 0 || (own && same(own.category, source.name)));
}

/** Payments under their category, in alphabetical order. */
export function groupByCategory(payments: PaymentEvent[]): Array<{ category: string; payments: PaymentEvent[] }> {
  const groups = new Map<string, PaymentEvent[]>();
  for (const payment of payments) {
    const category = payment.category ?? 'Dues';
    groups.set(category, [...(groups.get(category) ?? []), payment]);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([category, items]) => ({ category, payments: items }));
}
