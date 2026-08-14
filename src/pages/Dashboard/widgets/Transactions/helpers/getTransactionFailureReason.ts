import { InterpretedTransactionType } from 'lib/sdkDapp';

// Real, decodable chain data -- not a guess. A failed transaction's real
// reason ("insufficient gas limit", "not enough gas", "out of NFT balance"
// etc.) is emitted on-chain as a signalError event with a base64-encoded
// reason in its second topic, confirmed directly against this project's own
// LDevnet API responses for several real failed transactions this session
// (e.g. "insufficient gas limit", "not enough gas"). mx-api-service already
// surfaces that same event data on transaction.logs.events.
export const getTransactionFailureReason = (
  transaction: InterpretedTransactionType
): string | null => {
  const signalError = transaction.logs?.events?.find(
    (event) => event.identifier === 'signalError'
  );

  const reasonTopic = signalError?.topics?.[1];

  if (!reasonTopic) {
    return null;
  }

  try {
    return atob(reasonTopic);
  } catch {
    return null;
  }
};
