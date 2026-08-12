import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { OutputContainer } from 'components/OutputContainer';
import { useGetAccountInfo, TokenType } from 'lib/sdkDapp';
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

// Truncation feedback ("+N more") used to live here too, duplicating the
// CanopyPanel header's own "View All" -- both pointed at the exact same
// /tokens destination, so it was redundant rather than a genuinely
// different affordance. Dropped in favor of the single header action.
export const Tokens = ({ capped = true }: TokensProps) => {
  const { websocketEvent, address } = useGetAccountInfo();
  const [fetchTokens, { data: tokens, isLoading }] = useLazyGetTokensQuery();
  const { activeNetwork } = useSelector(networkSelector);
  const { visibleItems } = useCappedList(tokens, capped ? 5 : Infinity);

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
    <div className='flex flex-1 flex-col justify-center p-[22px] font-canopySans'>
      <OutputContainer isLoading={isLoading} className='p-0'>
        {visibleItems?.map((token: TokenType) => (
          <TokenRow key={token.identifier} token={token} />
        ))}
      </OutputContainer>
    </div>
  );
};
