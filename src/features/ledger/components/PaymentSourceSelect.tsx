import type { MoneySource } from '../model/payments';

export function naira(amount: number | string): string {
  return Number(amount).toLocaleString('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

/** Choose the payment to take money from, seeing what is left in each and what will remain. */
export default function PaymentSourceSelect({ id, sources, value, onChange, loading, amount, checkAmount }: {
  id: string;
  sources: MoneySource[];
  value: string;
  onChange: (value: string) => void;
  loading: boolean;
  amount: number;
  /** Off when an old entry's money isn't being changed. */
  checkAmount: boolean;
}) {
  const source = sources.find((item) => item.id === value);
  return (
    <>
      <select id={id} required disabled={loading} value={source?.id ?? ''} onChange={(e) => onChange(e.target.value)} className="input-base">
        <option value="">{loading ? 'Loading…' : 'Choose a payment'}</option>
        {sources.map((item) => <option key={item.id} value={item.id}>{item.title} ({naira(item.available)} left)</option>)}
      </select>
      {!loading && !sources.length && <p className="text-xs text-muted mt-1">No payment has money in it yet.</p>}
      {source && checkAmount && amount > 0 && (amount > source.available ? (
        <p role="alert" className="text-xs text-danger mt-1">
          {source.available > 0 ? `${source.title} only has ${naira(source.available)} left.` : `There is no money left in ${source.title}.`}
        </p>
      ) : (
        <p className="text-xs text-dim mt-1">{naira(source.available - amount)} will be left in {source.title}.</p>
      ))}
    </>
  );
}
