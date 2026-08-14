import { MouseEvent } from 'react';
import { faArrowUp } from '@fortawesome/free-solid-svg-icons';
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
    <div className='flex items-center justify-between rounded-[8px] p-3 hover:bg-canopy-bg3'>
      <div className='flex min-w-0 items-center gap-3'>
        {logo ? (
          <img
            src={logo}
            alt={token.ticker}
            className='h-[34px] w-[34px] shrink-0 rounded-full'
          />
        ) : (
          <span className='flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-canopy-bg3 text-[13px] font-medium text-canopy-offDim'>
            {token.ticker?.charAt(0)}
          </span>
        )}
        <div className='min-w-0'>
          <div className='flex items-center gap-2'>
            <span className='truncate text-sm font-medium text-canopy-off'>
              {token.ticker}
            </span>
            {drwaPolicy?.regulated && (
              <span className='shrink-0 rounded border border-canopy-gold/40 bg-canopy-gold/10 px-2 py-0.5 text-xs font-semibold text-canopy-gold'>
                DRWA
              </span>
            )}
          </div>
          {/* No real per-token price source exists (bug #14e -- every ESDT
              hardcoded usdValue: 0), so this states a fact that's always
              real regardless of token: its decimal precision, not an
              invented description. */}
          <div className='truncate font-canopyMono text-xs text-canopy-offDim'>
            {token.decimals} decimals
          </div>
        </div>
      </div>
      <div className='flex shrink-0 items-center gap-3.5'>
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
            <div className='text-sm font-medium text-canopy-off'>
              <FormatAmount
                value={token.balance}
                decimals={token.decimals}
                egldLabel=''
              />
            </div>
            <div className='font-canopyMono text-xs text-canopy-offDim'>
              no price feed
            </div>
          </div>
        )}
        <button
          aria-label={`Send ${token.ticker}`}
          className='flex h-[30px] w-[30px] items-center justify-center rounded-[8px] border border-canopy-lineStrong text-canopy-off hover:border-canopy-forest'
          data-testid={`send-${token.identifier}`}
          onClick={handleSend}
        >
          <FontAwesomeIcon icon={faArrowUp} className='h-[11px] w-[11px]' />
        </button>
      </div>
    </div>
  );
};
