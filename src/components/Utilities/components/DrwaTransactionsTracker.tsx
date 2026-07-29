import { useEffect, useRef } from 'react';
import { useGetFailedTransactionsSessions } from 'lib/sdkDapp';
import { showDrwaFailureToast } from './helpers/drwaFailure';

export const DrwaTransactionsTracker = () => {
  const failedTransactionSessions = useGetFailedTransactionsSessions();
  const notifiedSessionsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    Object.entries(failedTransactionSessions).forEach(
      ([sessionId, session]) => {
        if (notifiedSessionsRef.current.has(sessionId)) {
          return;
        }

        notifiedSessionsRef.current.add(sessionId);
        const errorMessage = session.errorMessage;

        if (!errorMessage) {
          return;
        }

        showDrwaFailureToast(sessionId, errorMessage);
      }
    );
  }, [failedTransactionSessions]);

  return null;
};
