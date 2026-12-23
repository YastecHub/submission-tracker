import api from './axios';
import type { Ledger, LedgerPayment, Transaction, TransactionType } from '../types';

export interface LedgerQuery {
  page?: number;
  limit?: number;
  type?: TransactionType;
}

export async function fetchPublicLedger(params: LedgerQuery = {}, studentToken?: string): Promise<Ledger> {
  const { data } = await api.get<Ledger>('/api/transparency/ledger', {
    params,
    headers: studentToken ? { Authorization: `Bearer ${studentToken}` } : undefined,
  });
  return data;
}

export interface AdminLedgerQuery extends LedgerQuery {
  includeDeleted?: boolean;
  /** A payment's id, or "other". */
  payment?: string;
  search?: string;
}

export async function fetchAdminTransactions(params: AdminLedgerQuery = {}, signal?: AbortSignal): Promise<Ledger> {
  const { data } = await api.get<Ledger>('/api/transactions', { params, signal });
  return data;
}

export async function fetchLedgerPayments(signal?: AbortSignal): Promise<LedgerPayment[]> {
  const { data } = await api.get<LedgerPayment[]>('/api/transactions/payments', { signal });
  return data;
}

export interface TransactionPayload {
  type: TransactionType;
  amount: string;
  description: string;
  /** The payment the money belongs to or is taken from, or "other". */
  payment: string;
  occurredAt: string;
  proof?: File | null;
  removeProof?: boolean;
}

function toFormData(payload: TransactionPayload): FormData {
  const fd = new FormData();
  fd.append('type', payload.type);
  fd.append('amount', payload.amount);
  fd.append('description', payload.description);
  fd.append('payment', payload.payment);
  fd.append('occurredAt', payload.occurredAt);
  if (payload.proof) fd.append('proof', payload.proof);
  if (payload.removeProof) fd.append('removeProof', 'true');
  return fd;
}

export async function createTransactionRequest(payload: TransactionPayload): Promise<Transaction> {
  const { data } = await api.post<Transaction>('/api/transactions', toFormData(payload), {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function updateTransactionRequest(
  id: string,
  payload: TransactionPayload
): Promise<Transaction> {
  const { data } = await api.patch<Transaction>(`/api/transactions/${id}`, toFormData(payload), {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function deleteTransactionRequest(id: string): Promise<void> {
  await api.delete(`/api/transactions/${id}`);
}
