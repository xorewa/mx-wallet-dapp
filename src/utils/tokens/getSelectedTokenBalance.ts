import { getEgldLabel, TokenType } from 'lib/sdkDapp';
import { PartialNftType } from 'lib/sdkDappForm';
import { formatAmount, DECIMALS, DIGITS } from 'lib/sdkDappUtils';

export const getSelectedTokenBalance = ({
  isNFT,
  selectedToken,
  tokens
}: {
  isNFT: boolean;
  selectedToken?: string;
  // A safe widening, not a behavior change: (A | B)[] accepts everything
  // A[] | B[] did (any homogeneous array of one member is trivially an array
  // of the union), plus Send's merged ESDT+NFT list, which is genuinely
  // mixed-type.
  tokens?: (PartialNftType | TokenType)[];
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
    addCommas: true
  });
};
