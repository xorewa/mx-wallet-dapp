import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { EmptyState } from 'components/EmptyState';
import { MxLink } from 'components/MxLink';
import { OutputContainer } from 'components/OutputContainer';
import { useGetAccountInfo, TokenType } from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { useLazyGetTokensQuery } from 'redux/endpoints';
import { networkSelector } from 'redux/selectors';
import { TokenRow } from './components';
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

  if (!isLoading && tokens?.length === 0) {
    return (
      <div className='flex flex-col'>
        <EmptyState text='No tokens owned! Your tokens will appear here.' />
        <div className='mt-5'>
          <MxLink
            className='inline-block rounded-lg bg-brand px-4 py-2 text-sm text-neutral-900'
            data-testid={DataTestIdsEnum.issueTokenBtn}
            to={RouteNamesEnum.issueToken}
          >
            Issue Token
          </MxLink>
        </div>
      </div>
    );
  }

  return (
    <div className='flex flex-col'>
      {hasMore && (
        <div className='mb-3 flex items-center justify-end gap-3'>
          <span className='text-xs text-neutral-500'>{tokens?.length}</span>
          <MxLink
            className='rounded-low bg-neutral-800 px-3 py-1.5 text-xs text-neutral-200 hover:bg-neutral-700'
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
        <p className='mt-3 text-center text-xs text-neutral-600'>
          +{(tokens?.length ?? 0) - (visibleItems?.length ?? 0)} More...
        </p>
      )}
      <div className='mt-5'>
        <MxLink
          className='inline-block rounded-lg bg-brand px-4 py-2 text-sm text-neutral-900'
          data-testid={DataTestIdsEnum.issueTokenBtn}
          to={RouteNamesEnum.issueToken}
        >
          Issue Token
        </MxLink>
      </div>
    </div>
  );
};
