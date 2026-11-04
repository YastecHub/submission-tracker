import type { StudentPayment } from '../api/studentPayments';

export function naira(amount: string): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return `₦${amount}`;
  return `₦${value.toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
}

/** "Due today", "Due tomorrow", "3 days left", or the date when it's further away. */
export function dueLabel(deadline: string, now: Date = new Date()): string {
  const ms = new Date(deadline).getTime() - now.getTime();
  if (ms <= 0) return 'Closed';
  const hours = ms / 3_600_000;
  if (hours < 24) return hours < 1 ? 'Closes within the hour' : `Closes in ${Math.floor(hours)} hour${Math.floor(hours) === 1 ? '' : 's'}`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} left`;
  return `Due ${new Date(deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
}

export const STATUS_TEXT: Record<StudentPayment['status'], { label: string; badge: string }> = {
  to_pay: { label: 'Not paid yet', badge: 'badge-accent' },
  pending: { label: 'Receipt sent, waiting for a class rep', badge: 'badge' },
  confirmed: { label: 'Paid and confirmed', badge: 'badge-success' },
  rejected: { label: 'Receipt not accepted', badge: 'badge-danger' },
};

export function groupStudentPayments(payments: StudentPayment[]) {
  return {
    toPay: payments.filter((payment) => payment.isOpen && payment.status === 'to_pay'),
    sent: payments.filter((payment) => payment.status !== 'to_pay'),
  };
}
