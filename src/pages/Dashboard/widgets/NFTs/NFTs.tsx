import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { MxLink } from 'components/MxLink';
import { OutputContainer } from 'components/OutputContainer';
import { useGetAccountInfo } from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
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

export const NFTs = ({ capped = true }: NFTsProps) => {
  const { websocketEvent, address } = useGetAccountInfo();
  const [fetchNFTs, { data: nftsData, isLoading }] = useLazyGetNftsQuery();
  const { activeNetwork } = useSelector(networkSelector);
  const { visibleItems, hasMore } = useCappedList(
    nftsData,
    capped ? 5 : Infinity
  );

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
    <div className='flex flex-col p-[22px] font-canopySans'>
      {hasMore && (
        <div className='mb-3 flex items-center justify-end gap-3'>
          <span className='text-xs text-canopy-offDim'>{nftsData?.length}</span>
          <MxLink
            className='rounded-full border border-canopy-lineStrong px-3 py-1.5 text-xs text-canopy-offDim hover:border-canopy-forest hover:text-canopy-off'
            data-testid={DataTestIdsEnum.nftsViewAllBtn}
            to={RouteNamesEnum.nfts}
          >
            View All
          </MxLink>
        </div>
      )}
      <OutputContainer
        isLoading={isLoading}
        className='p-0 max-h-screen flex flex-wrap justify-center gap-3 py-3'
      >
        {visibleItems?.map((nft) => <NFTRow key={nft.identifier} nft={nft} />)}
      </OutputContainer>
      {!isLoading &&
        (hasMore ? (
          <p className='mt-3 text-center text-xs text-canopy-offDim'>
            +{(nftsData?.length ?? 0) - (visibleItems?.length ?? 0)} More...
          </p>
        ) : (
          <p className='mt-3 text-center text-xs text-canopy-offDim'>
            That&apos;s all folks!
          </p>
        ))}
    </div>
  );
};
