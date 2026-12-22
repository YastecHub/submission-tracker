import { useCallback } from 'react';
import { fetchLedgerCategories } from '../../../api/transactions';
import { useRemoteData } from '../../../hooks/useRemoteData';

export function useLedgerCategories(enabled = true) {
  const load = useCallback((signal: AbortSignal) => fetchLedgerCategories(signal), []);
  return useRemoteData(load, 0, enabled);
}
