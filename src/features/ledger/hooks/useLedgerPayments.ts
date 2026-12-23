import { useCallback } from 'react';
import { fetchLedgerPayments } from '../../../api/transactions';
import { useRemoteData } from '../../../hooks/useRemoteData';

export function useLedgerPayments() {
  const load = useCallback((signal: AbortSignal) => fetchLedgerPayments(signal), []);
  return useRemoteData(load);
}
