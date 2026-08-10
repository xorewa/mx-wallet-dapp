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
    <div className='flex items-center justify-between p-4 rounded-lg border-b border-neutral-800'>
      <div className='flex items-center space-x-4'>
        {logo ? (
          <img src={logo} alt={token.ticker} className='w-8 h-8' />
        ) : (
          <FontAwesomeIcon icon={faCoins} className='token-item-logo-coins' />
        )}
        <div className='flex items-center gap-2'>
          <span>{token.ticker}</span>
          {drwaPolicy?.regulated && (
            <span className='rounded border border-gold/40 bg-gold/10 px-2 py-0.5 text-xs font-semibold text-gold'>
              DRWA
            </span>
          )}
        </div>
      </div>
      <div className='flex items-center space-x-4'>
        {token.balance && (
          <div className='text-right'>
            {/* `showLabel` isn't a real prop of this FormatAmount (it wraps
                sdk-dapp's FormatAmountController, which has no such option --
                confirmed against its actual source: getLabel() only ever
                looks at `token`/`egldLabel`, so passing showLabel here was
                always a silent no-op). Worse, with neither `decimals` nor
                `egldLabel`/`token` set, this fell back to the *network's*
                defaults (18-decimal EGLD formatting and the "xEGLD" label)
                for every ESDT regardless of its own decimals or ticker --
                showing "1000000000.0000 xEGLD" for a token that isn't EGLD
                and may not even have 18 decimals. `decimals` must come from
                the token itself; `egldLabel=''` suppresses the unit suffix
                since the ticker is already shown on the left of this row. */}
            <FormatAmount
              value={token.balance}
              decimals={token.decimals}
              egldLabel=''
            />
          </div>
        )}
        <button
          className='text-neutral-900 rounded bg-brand px-2 py-1'
          data-testid={`send-${token.identifier}`}
          onClick={handleSend}
        >
          <FontAwesomeIcon icon={faArrowUp} />
        </button>
      </div>
    </div>
  );
};
