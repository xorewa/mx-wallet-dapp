import { MouseEvent } from 'react';
import { faArrowUp, faCoins } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useNavigate } from 'react-router-dom';
import { FormatAmount, TokenType } from 'lib/sdkDapp';
import { SearchParamsEnum } from 'localConstants';
import { DrwaTokenPolicyType } from 'types';
import { sendRouteBuilder } from 'utils/routes';

const getDrwaPolicyFromToken = (
  token: unknown
): DrwaTokenPolicyType | undefined => {
  if (!token || typeof token !== 'object' || !('drwa' in token)) {
    return undefined;
  }

  return (token as { drwa?: DrwaTokenPolicyType }).drwa;
};

export const TokenRow = ({ token }: { token: TokenType }) => {
  const navigate = useNavigate();
  const logo = token.assets?.svgUrl;
  const drwaPolicy = getDrwaPolicyFromToken(token);

  const handleSend = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    navigate(
      sendRouteBuilder({
        [SearchParamsEnum.tokenId]: token.identifier
      })
    );
  };

  return (
    <div className='flex items-center justify-between p-4 rounded-lg border-b border-gray-200'>
      <div className='flex items-center space-x-4'>
        {logo ? (
          <img src={logo} alt={token.ticker} className='w-8 h-8' />
        ) : (
          <FontAwesomeIcon icon={faCoins} className='token-item-logo-coins' />
        )}
        <div className='flex items-center gap-2'>
          <span>{token.ticker}</span>
          {drwaPolicy?.regulated && (
            <span className='rounded border border-purple-300 bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-700'>
              DRWA
            </span>
          )}
        </div>
      </div>
      <div className='flex items-center space-x-4'>
        {token.balance && (
          <div className='text-right'>
            <FormatAmount value={token.balance} showLabel={false} />
          </div>
        )}
        <button
          className='text-white rounded bg-blue-600 px-2 py-1'
          data-testid={`send-${token.identifier}`}
          onClick={handleSend}
        >
          <FontAwesomeIcon icon={faArrowUp} />
        </button>
      </div>
    </div>
  );
};
