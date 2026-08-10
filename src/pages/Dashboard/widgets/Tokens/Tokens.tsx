import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { MxLink } from 'components/MxLink';
import { OutputContainer } from 'components/OutputContainer';
import { useGetAccountInfo, TokenType } from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { useLazyGetTokensQuery } from 'redux/endpoints';
import { networkSelector } from 'redux/selectors';
import { TokenRow } from './components';
import { CanopyEmptyState } from '../../components';
import { useCappedList } from '../../hooks';

interface TokensProps {
  // The Dashboard widget shows a capped preview with a "View All" link to
  // the full /tokens page, which renders this same component uncapped.
  capped?: boolean;
}

export const Tokens = ({ capped = true }: TokensProps) => {
  const { websocketEvent, address } = useGetAccountInfo();
  const [fetchTokens, { data: tokens, isLoading }] = useLazyGetTokensQuery();
  const { activeNetwork } = useSelector(networkSelector);
  const { visibleItems, hasMore } = useCappedList(
    tokens,
    capped ? 5 : Infinity
  );

  useEffect(() => {
    fetchTokens(address);
  }, [address, websocketEvent, activeNetwork]);

  // Issue Token already lives in the sidebar's Tools group -- dropped here
  // to avoid duplicating that entry point inside the panel itself.
  if (!isLoading && tokens?.length === 0) {
    return (
      <CanopyEmptyState
        headline='No tokens owned!'
        description='Your tokens will appear here.'
      />
    );
  }

  return (
    <div className='flex flex-col p-[22px] font-canopySans'>
      {hasMore && (
        <div className='mb-3 flex items-center justify-end gap-3'>
          <span className='text-xs text-canopy-offDim'>{tokens?.length}</span>
          <MxLink
            className='rounded-full border border-canopy-lineStrong px-3 py-1.5 text-xs text-canopy-offDim hover:border-canopy-forest hover:text-canopy-off'
            data-testid={DataTestIdsEnum.tokensViewAllBtn}
            to={RouteNamesEnum.tokens}
          >
            View All
          </MxLink>
        </div>
      )}
      <OutputContainer isLoading={isLoading} className='p-0'>
        {visibleItems?.map((token: TokenType) => (
          <TokenRow key={token.identifier} token={token} />
        ))}
      </OutputContainer>
      {hasMore && (
        <p className='mt-3 text-center text-xs text-canopy-offDim'>
          +{(tokens?.length ?? 0) - (visibleItems?.length ?? 0)} More...
        </p>
      )}
    </div>
  );
};
