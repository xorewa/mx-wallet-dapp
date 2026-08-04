import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { EmptyState } from 'components/EmptyState';
import { MxLink } from 'components/MxLink';
import { OutputContainer } from 'components/OutputContainer';
import { useGetAccountInfo } from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { useLazyGetNftsQuery } from 'redux/endpoints';
import { networkSelector } from 'redux/selectors';
import { NFTRow } from './components';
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

  if (!isLoading && nftsData?.length === 0) {
    return (
      <div className='flex flex-col'>
        <EmptyState text='No NFTs or SFTs owned! Your NFTs and SFTs will appear here.' />
        <div className='mt-5 flex flex-row gap-4'>
          <MxLink
            className='inline-block rounded-lg bg-brand px-4 py-2 text-sm text-neutral-900'
            data-testid={DataTestIdsEnum.issueNftBtn}
            to={RouteNamesEnum.createNft}
          >
            Create NFT
          </MxLink>
        </div>
      </div>
    );
  }

  return (
    <div className='flex flex-col'>
      {hasMore && (
        <div className='mb-3 flex items-center justify-end gap-3'>
          <span className='text-xs text-neutral-500'>{nftsData?.length}</span>
          <MxLink
            className='rounded-low bg-neutral-800 px-3 py-1.5 text-xs text-neutral-200 hover:bg-neutral-700'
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
          <p className='mt-3 text-center text-xs text-neutral-600'>
            +{(nftsData?.length ?? 0) - (visibleItems?.length ?? 0)} More...
          </p>
        ) : (
          <p className='mt-3 text-center text-xs text-neutral-600'>
            That&apos;s all folks!
          </p>
        ))}
      <div className='mt-5 flex flex-row gap-4'>
        <MxLink
          className='inline-block rounded-lg bg-brand px-4 py-2 text-sm text-neutral-900'
          data-testid={DataTestIdsEnum.issueNftBtn}
          to={RouteNamesEnum.createNft}
        >
          Create NFT
        </MxLink>
      </div>
    </div>
  );
};
