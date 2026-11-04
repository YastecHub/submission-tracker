import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useRemoteData } from '../../../hooks/useRemoteData';
import { getStudentPayments } from '../api/studentPayments';
import { dueLabel, groupStudentPayments, naira } from '../model/studentPayments';

/** Home-page reminder: shows only when there's something open to pay. */
export default function StudentPaymentsHomeCard({ token }: { token: string }) {
  const load = useCallback((signal: AbortSignal) => getStudentPayments(token, signal), [token]);
  const state = useRemoteData(load, 0);
  const { toPay } = groupStudentPayments(state.data?.payments ?? []);
  if (toPay.length === 0) return null;
  const next = toPay[0];
  return (
    <section aria-label="Payments to make" className="card-base p-4 sm:p-5 mb-6 border-[color:var(--nx-accent)]">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs uppercase tracking-wider text-accent font-semibold">
            {toPay.length === 1 ? '1 payment to make' : `${toPay.length} payments to make`}
          </p>
          <p className="font-semibold mt-1 truncate">{next.title} · {naira(next.amount)}</p>
          <p className="text-xs text-dim mt-0.5">{dueLabel(next.deadline)}</p>
        </div>
        <div className="flex gap-2">
          {toPay.length === 1 ? (
            <Link to={`/payment/${next.slug}`} className="btn-primary flex-1 sm:flex-initial justify-center whitespace-nowrap">Pay now →</Link>
          ) : (
            <Link to="/student/payments" className="btn-primary flex-1 sm:flex-initial justify-center whitespace-nowrap">See payments →</Link>
          )}
        </div>
      </div>
    </section>
  );
}
