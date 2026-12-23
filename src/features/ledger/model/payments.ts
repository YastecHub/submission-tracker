import type { LedgerPayment, Transaction } from '../../../types';

/** Money that belongs to no payment. */
export const OTHER_MONEY = 'other';
export const OTHER_MONEY_TITLE = 'Other money';

/** The payment an entry belongs to, or "other". */
export function paymentOf(entry: Pick<Transaction, 'paymentEventId'>): string {
  return entry.paymentEventId ?? OTHER_MONEY;
}

export interface MoneySource {
  id: string;
  title: string;
  available: number;
}

/**
 * Payments money can be taken from, with what is left in each. When editing money out, its own
 * amount counts as available, and its payment stays in the list even if it is empty.
 */
export function moneySources(payments: LedgerPayment[], editing: Transaction | null): MoneySource[] {
  const own = editing?.type === 'debit' ? editing : null;
  const isOwn = (id: string) => !!own && paymentOf(own) === id;
  return payments
    .map((payment) => ({
      id: payment.id,
      title: payment.title,
      available: Math.round((Number(payment.balance) + (isOwn(payment.id) ? Number(own!.amount) : 0)) * 100) / 100,
    }))
    .filter((source) => source.available > 0 || isOwn(source.id));
}

/** Where recorded money in can go: any payment, or other money. */
export function moneyDestinations(payments: LedgerPayment[]): Array<{ id: string; title: string }> {
  return [...payments.filter((payment) => payment.id !== OTHER_MONEY), { id: OTHER_MONEY, title: `${OTHER_MONEY_TITLE} (not from a payment)` }];
}
