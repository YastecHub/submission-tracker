import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useStudentAuth } from '../context/StudentAuthContext';
import { useRemoteData } from '../hooks/useRemoteData';
import { getStudentPayments, type StudentPayment } from '../features/payments/api/studentPayments';
import { dueLabel, groupStudentPayments, naira, STATUS_TEXT } from '../features/payments/model/studentPayments';

function PaymentRow({ payment }: { payment: StudentPayment }) {
  const status = STATUS_TEXT[payment.status];
  const sentOn = payment.receipt
    ? new Date(payment.receipt.submittedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    : null;
  return (
    <li className="card-base p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug">{payment.title}</h3>
          {payment.description && <p className="text-sm text-muted mt-1 line-clamp-2">{payment.description}</p>}
        </div>
        <p className="text-lg font-semibold text-accent shrink-0">{naira(payment.amount)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
        <span className={`badge ${status.badge}`}>{status.label}</span>
        {payment.isOpen && <span className="text-dim">{dueLabel(payment.deadline)}</span>}
        {sentOn && <span className="text-dim">Sent {sentOn}</span>}
      </div>
      {payment.status === 'rejected' && (
        <p className="text-sm text-muted mt-3">
          {payment.receipt?.note ? <>Reason: <span className="text-[color:var(--nx-text)]">{payment.receipt.note}</span>. </> : null}
          Talk to a class rep to sort it out.
        </p>
      )}
      <div className="mt-4">
        {payment.status === 'to_pay' && (
          <Link to={`/payment/${payment.slug}`} className="btn-primary w-full sm:w-auto justify-center">Pay and upload receipt →</Link>
        )}
        {payment.status === 'pending' && payment.receipt && (
          <Link to={`/payment/${payment.slug}/success?id=${payment.receipt.id}`} className="btn-secondary w-full sm:w-auto justify-center">Check status</Link>
        )}
        {payment.status === 'confirmed' && payment.hasTickets && (
          <Link to="/student/tickets" className="btn-secondary w-full sm:w-auto justify-center">View my ticket</Link>
        )}
      </div>
    </li>
  );
}

export default function StudentPaymentsPage() {
  const { token } = useStudentAuth();
  const load = useCallback((signal: AbortSignal) => getStudentPayments(token!, signal), [token]);
  const state = useRemoteData(load, 60_000, Boolean(token));
  const { toPay, sent } = groupStudentPayments(state.data?.payments ?? []);

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-7">
        <div>
          <p className="text-xs uppercase tracking-wider text-accent font-semibold">Class payments</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">Payments</h1>
          <p className="text-sm text-muted mt-2">Every payment the class reps open shows up here. Tap one to pay and upload your receipt.</p>
        </div>
        <Link to="/student/tickets" className="btn-secondary !py-2 w-full sm:w-auto justify-center">My tickets</Link>
      </div>

      {state.error ? (
        <div role="alert" className="alert-danger">We couldn&apos;t load your payments. <button type="button" className="underline font-semibold" onClick={() => void state.refresh()}>Try again</button></div>
      ) : state.loading && !state.data ? (
        <div className="space-y-3" aria-label="Loading payments">{[0, 1].map((n) => <div key={n} className="card-base h-36 animate-pulse" />)}</div>
      ) : (
        <>
          <section aria-labelledby="to-pay-heading" className="mb-10">
            <h2 id="to-pay-heading" className="text-lg font-semibold tracking-tight mb-3">To pay {toPay.length > 0 && <span className="badge badge-accent ml-1">{toPay.length}</span>}</h2>
            {toPay.length === 0 ? (
              <div className="card-base p-6 text-center">
                <p className="text-lg font-semibold">You&apos;re all caught up 🎉</p>
                <p className="text-sm text-muted mt-1">There&apos;s nothing open for you to pay right now.</p>
              </div>
            ) : (
              <ul className="space-y-3">{toPay.map((payment) => <PaymentRow key={payment.id} payment={payment} />)}</ul>
            )}
          </section>
          {sent.length > 0 && (
            <section aria-labelledby="sent-heading">
              <h2 id="sent-heading" className="text-lg font-semibold tracking-tight mb-3">Receipts you&apos;ve sent</h2>
              <ul className="space-y-3">{sent.map((payment) => <PaymentRow key={payment.id} payment={payment} />)}</ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}
