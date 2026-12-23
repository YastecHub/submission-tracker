import { useState } from 'react';
import type { LedgerPayment } from '../../../types';
import { naira } from './PaymentSourceSelect';

const SHOWN_AT_FIRST = 6;

/** What was collected, taken out and is left for each payment. With onSelect, choosing one filters the list below. */
export default function PaymentBalances({ payments, selected = '', onSelect }: {
  payments: LedgerPayment[];
  selected?: string;
  onSelect?: (id: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  if (!payments.length) return null;
  const shown = showAll ? payments : payments.filter((payment, index) => index < SHOWN_AT_FIRST || payment.id === selected);
  const content = (payment: LedgerPayment) => (
    <>
      <span className="block text-sm font-medium break-words">{payment.title}</span>
      <span className={`block text-lg font-semibold mt-1 break-words ${Number(payment.balance) < 0 ? 'text-danger' : ''}`}>{naira(payment.balance)} left</span>
      <span className="block text-xs text-dim mt-1">{naira(payment.moneyIn)} in · {naira(payment.moneyOut)} taken out</span>
    </>
  );
  return (
    <section aria-labelledby="payment-balances" className="mb-5">
      <h2 id="payment-balances" className="text-base font-semibold mb-2">Money by payment</h2>
      <ul className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
        {shown.map((payment) => (
          <li key={payment.id}>
            {onSelect ? (
              <button
                type="button"
                aria-pressed={selected === payment.id}
                onClick={() => onSelect(selected === payment.id ? '' : payment.id)}
                className={`card-interactive w-full h-full p-3 sm:p-4 text-left ${selected === payment.id ? '!border-[color:var(--nx-accent)]' : ''}`}
              >
                {content(payment)}
              </button>
            ) : (
              <div className="card-base h-full p-3 sm:p-4">{content(payment)}</div>
            )}
          </li>
        ))}
      </ul>
      {payments.length > SHOWN_AT_FIRST && (
        <button type="button" className="text-sm text-accent hover:underline mt-2 min-h-11" onClick={() => setShowAll((value) => !value)}>
          {showAll ? 'Show fewer' : `Show all ${payments.length}`}
        </button>
      )}
    </section>
  );
}
