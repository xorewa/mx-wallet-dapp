import { useEffect } from 'react';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { OutputContainer } from 'components/OutputContainer';
import { useGetAccountInfo } from 'lib/sdkDapp';
import { useLazyGetNftsQuery } from 'redux/endpoints';
import { networkSelector } from 'redux/selectors';
import { NFTRow } from './components';
import { CanopyEmptyState } from '../../components';
import { useCappedList } from '../../hooks';

interface NFTsProps {
  // The Dashboard widget shows a capped preview with a "View All" link to
  // the full /nfts page, which renders this same component uncapped.
  capped?: boolean;
}

// Truncation feedback ("+N more") used to live here too, duplicating the
// CanopyPanel header's own "View All" -- both pointed at the exact same
// /nfts destination, so it was redundant rather than a genuinely different
// affordance. Dropped in favor of the single header action -- consistent
// with Tokens/Transactions, which likewise render nothing below the list
// once there's nothing more to show.
export const NFTs = ({ capped = true }: NFTsProps) => {
  const { websocketEvent, address } = useGetAccountInfo();
  const [fetchNFTs, { data: nftsData, isLoading }] = useLazyGetNftsQuery();
  const { activeNetwork } = useSelector(networkSelector);
  const { visibleItems } = useCappedList(nftsData, capped ? 5 : Infinity);

  useEffect(() => {
    fetchNFTs({ address });
  }, [address, websocketEvent, activeNetwork]);

  // Create NFT already lives in the sidebar's Tools group -- dropped here
  // to avoid duplicating that entry point inside the panel itself.
  if (!isLoading && nftsData?.length === 0) {
    return (
      <CanopyEmptyState
        headline='No NFTs or SFTs owned!'
        description='Your NFTs and SFTs will appear here.'
      />
    );
  }

  return (
    <div
      // Tight 20px inset matches the Dashboard panel card in the mockup;
      // the standalone /nfts page has no card border around this widget,
      // so it keeps the old roomier inset there (capped=false) until
      // Step 12 gives that page its own real layout.
      className={classNames('flex flex-col font-canopySans', {
        'px-5 pb-5': capped,
        'p-[22px]': !capped
      })}
    >
      <OutputContainer
        isLoading={isLoading}
        className='p-0 max-h-screen flex flex-wrap gap-3.5'
      >
        {visibleItems?.map((nft) => <NFTRow key={nft.identifier} nft={nft} />)}
      </OutputContainer>
    </div>
  );
};
