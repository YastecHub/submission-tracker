import { useCallback, useEffect, useRef } from 'react';
import { useRemoteData } from '../../../hooks/useRemoteData';
import { useElectionLive } from '../../elections/hooks/useElectionLive';
import { getStudentAwards } from '../api/awards';

/** The awards for one student, refreshed when a rep changes something (or every minute without a live connection). */
export function useStudentAwards(token: string) {
  const load = useCallback((signal: AbortSignal) => getStudentAwards(token, signal), [token]);
  const state = useRemoteData(load, 60_000);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { refresh } = state;
  // Spread over a second, so the whole class doesn't ask at the same instant.
  useElectionLive(token, { onAwards: () => { clearTimeout(timer.current); timer.current = setTimeout(() => void refresh(true), Math.random() * 1_000); } });
  useEffect(() => () => clearTimeout(timer.current), []);
  return state;
}
