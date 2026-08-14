import { getEgldLabel, TokenType } from 'lib/sdkDapp';
import { PartialNftType } from 'lib/sdkDappForm';
import { formatAmount, DECIMALS, DIGITS } from 'lib/sdkDappUtils';

export const getSelectedTokenBalance = ({
  isNFT,
  selectedToken,
  tokens,
  // Defaults to true (comma-formatted, human-readable) since every existing
  // caller uses this for on-screen "Available: X" text. Callers doing
  // BigNumber math on the result (balance validation, canEditNftAmount-style
  // checks) MUST pass false -- BigNumber() silently returns NaN for a
  // comma-containing string (confirmed: new BigNumber('9,751.89') -> NaN),
  // which made every "amount <= balance" check fail for any account with a
  // balance over 999, independent of the actual amount entered. This was a
  // real regression from an earlier fix in this same file that added
  // addCommas: true unconditionally for display purposes, without auditing
  // the (silently math-only) callers that reuse this same function.
  addCommas = true
}: {
  isNFT: boolean;
  selectedToken?: string;
  // A safe widening, not a behavior change: (A | B)[] accepts everything
  // A[] | B[] did (any homogeneous array of one member is trivially an array
  // of the union), plus Send's merged ESDT+NFT list, which is genuinely
  // mixed-type.
  tokens?: (PartialNftType | TokenType)[];
  addCommas?: boolean;
}) => {
  if (!tokens || tokens.length === 0) {
    return '0';
  }

  const currentToken = tokens.find(
    ({ identifier }) => identifier === selectedToken
  );

  if (!currentToken) {
    return '0';
  }

  // There may be NFTs without balance, so we return 1 by default
  if (!('balance' in currentToken) && isNFT) {
    return '1';
  }

  if (!currentToken.decimals && currentToken.identifier !== getEgldLabel()) {
    return currentToken.balance ?? '0';
  }

  return formatAmount({
    input: currentToken.balance ?? '0',
    decimals: currentToken.decimals ?? DECIMALS,
    digits: DIGITS,
    showLastNonZeroDecimal: true,
    addCommas
  });
};
