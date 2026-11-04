import api from '../../../api/axios';
import { studentAuthHeader } from '../../student-auth/api/studentAuth';

export type StudentPaymentStatus = 'to_pay' | 'pending' | 'confirmed' | 'rejected';

export interface StudentPayment {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  amount: string;
  deadline: string;
  hasTickets: boolean;
  isOpen: boolean;
  status: StudentPaymentStatus;
  receipt: { id: string; status: 'pending' | 'confirmed' | 'rejected'; note: string | null; submittedAt: string } | null;
}

export interface StudentPaymentsResponse {
  payments: StudentPayment[];
  toPayCount: number;
}

/** Every open payment plus the student's own receipts. */
export async function getStudentPayments(token: string, signal?: AbortSignal) {
  return (await api.get<StudentPaymentsResponse>('/api/payment-events/student', { signal, headers: studentAuthHeader(token) })).data;
}
