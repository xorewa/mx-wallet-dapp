import { useEffect, useRef } from 'react';
import {
  failedTransactionsSessionsSelector,
  successfulTransactionsSessionsSelector
} from '@multiversx/sdk-dapp/out/store/selectors/transactionsSelector';
import { useSdkDappSelector } from 'redux/sdkDapp.store';

/**
 * Local `TransactionsTracker` — v5-native replacement for the v4
 * `useTransactionsTracker`/`useBatchTransactionsTracker` hooks (removed in sdk-dapp
 * v5). Watches the v5 transactions store's successful/failed session maps and fires
 * the wallet's logging callbacks when a session transitions. v5's
 * `TransactionManager.track` already drives the session lifecycle; this component
 * only surfaces completion/failure for logging.
 */
export const TransactionsTracker = () => {
  const successfulSessions = useSdkDappSelector(
    successfulTransactionsSessionsSelector
  );
  const failedSessions = useSdkDappSelector(failedTransactionsSessionsSelector);

  // Track already-reported sessions so callbacks fire once per transition.
  const reportedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    Object.keys(successfulSessions).forEach((sessionId) => {
      if (reportedRef.current.has(`success:${sessionId}`)) {
        return;
      }
      reportedRef.current.add(`success:${sessionId}`);
      console.log(`Session ${sessionId} successfully completed`);
    });
  }, [successfulSessions]);

  useEffect(() => {
    Object.entries(failedSessions).forEach(
      ([sessionId, session]: [string, { errorMessage?: string }]) => {
        if (reportedRef.current.has(`fail:${sessionId}`)) {
          return;
        }
        reportedRef.current.add(`fail:${sessionId}`);
        const errorMessage = session?.errorMessage;
        if (errorMessage) {
          console.log(`Session ${sessionId} failed, ${errorMessage}`);
          return;
        }
        console.log(`Session ${sessionId} failed`);
      }
    );
  }, [failedSessions]);

  return null;
};
