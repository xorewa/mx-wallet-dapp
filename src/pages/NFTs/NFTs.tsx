import { useEffect, useMemo, useState } from 'react';
import { faImage } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { MxLink } from 'components/MxLink';
import { useAccountAssetPages } from 'hooks/useAccountAssetPages/useAccountAssetPages';
import {
  NftEnumType,
  useGetAccountInfo,
  useGetNetworkConfig
} from 'lib/sdkDapp';
import { CollectionTypeByNftEnum, DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { CanopyEmptyState } from 'pages/Dashboard/components';
import { AuthRedirectWrapper } from 'wrappers';
import { NftApiRow, NftDetails, safeAssetUrl } from './NftDetails';

type TypeFilter = 'all' | 'nft' | 'sft';

const Card = ({
  nft,
  onSelect
}: {
  nft: NftApiRow;
  onSelect: (nft: NftApiRow) => void;
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const nftType = CollectionTypeByNftEnum[nft.type as NftEnumType];
  const thumbnailUrl = safeAssetUrl(nft.media?.[0]?.thumbnailUrl);
  const showImage = Boolean(thumbnailUrl) && !imageFailed;
  const balance = nft.balance ?? (nftType === 'nft' ? '1' : 'Unavailable');
  const isDrwa = Boolean(nft.drwa?.regulated);

  return (
    <button
      type='button'
      onClick={() => onSelect(nft)}
      aria-label={'View details for ' + nft.identifier}
      className='overflow-hidden rounded-[10px] border border-canopy-line bg-canopy-bg2 text-left hover:border-brand'
    >
      {showImage ? (
        <img
          src={thumbnailUrl}
          alt={`${nft.identifier} ${nftType} Image`}
          onError={() => setImageFailed(true)}
          referrerPolicy='no-referrer'
          className='h-[120px] w-full object-cover'
        />
      ) : (
        <div
          role='img'
          aria-label={`${nft.identifier} ${nftType} — image unavailable`}
          className='flex h-[120px] w-full items-center justify-center text-canopy-offDim'
          style={{
            background:
              'repeating-linear-gradient(45deg, #16281D, #16281D 6px, #0F1B14 6px, #0F1B14 12px)'
          }}
        >
          <FontAwesomeIcon icon={faImage} className='h-5 w-5' />
        </div>
      )}
      <div className='p-[11px]'>
        <div className='flex items-center gap-[7px]'>
          <span className='truncate text-[13.5px] font-medium text-canopy-off'>
            {nft.name}
          </span>
          {nftType === 'sft' && (
            <span className='shrink-0 rounded-full border border-canopy-lineStrong px-[7px] py-px font-canopyMono text-[10px] uppercase text-canopy-offDim'>
              SFT
            </span>
          )}
          {isDrwa && (
            <span className='shrink-0 rounded-full border border-canopy-gold/40 bg-canopy-gold/[0.12] px-[7px] py-px font-canopyMono text-[10px] uppercase text-canopy-gold'>
              DRWA
            </span>
          )}
        </div>
        <div className='mt-0.5 truncate font-canopyMono text-[11px] text-canopy-offDim'>
          {nft.ticker ?? nft.identifier} · {balance} held
        </div>
      </div>
    </button>
  );
};

export const NFTs = () => {
  const {
    network: { apiAddress, explorerAddress }
  } = useGetNetworkConfig();
  const [selected, setSelected] = useState<NftApiRow | null>(null);
  const { websocketEvent, address } = useGetAccountInfo();
  const { rows, isLoading, hasMore, error, loadMore, refresh } =
    useAccountAssetPages<NftApiRow>({
      apiAddress,
      address,
      kind: 'nfts',
      refreshKey: websocketEvent
    });
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  useEffect(() => setSelected(null), [address, apiAddress]);

  const collectionCount = useMemo(
    () => new Set(rows.map((nft) => nft.collection)).size,
    [rows]
  );

  const filteredRows = rows.filter((nft) => {
    const nftType = CollectionTypeByNftEnum[nft.type as NftEnumType];
    if (typeFilter === 'all') {
      return true;
    }
    return nftType === typeFilter;
  });

  const filterPillClassName = (active: boolean) =>
    classNames(
      'rounded-full border px-[13px] py-[7px] text-[12.5px] font-medium',
      active
        ? 'border-canopy-forestDim bg-canopy-forest/[0.14] text-success-400'
        : 'border-canopy-lineStrong text-canopy-offDim hover:text-canopy-off'
    );

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col font-canopySans text-canopy-off'>
        <div className='mb-4 flex items-end justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-semibold text-canopy-off'>NFTs</h1>
            <p className='mt-1.5 text-[13.5px] text-canopy-offDim'>
              {rows.length} item{rows.length === 1 ? '' : 's'} across{' '}
              {collectionCount} collection{collectionCount === 1 ? '' : 's'}
              {hasMore ? ' · more available' : ''}
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <button
              type='button'
              onClick={() => setTypeFilter('all')}
              className={filterPillClassName(typeFilter === 'all')}
            >
              All
            </button>
            <button
              type='button'
              onClick={() => setTypeFilter('nft')}
              className={filterPillClassName(typeFilter === 'nft')}
            >
              NFT
            </button>
            <button
              type='button'
              onClick={() => setTypeFilter('sft')}
              className={filterPillClassName(typeFilter === 'sft')}
            >
              SFT
            </button>
            <MxLink
              className='rounded-[8px] bg-brand px-3.5 py-[7px] text-[12.5px] font-semibold text-neutral-900 hover:opacity-90'
              data-testid={DataTestIdsEnum.issueNftBtn}
              to={RouteNamesEnum.createNft}
            >
              New NFT
            </MxLink>
          </div>
        </div>

        {!isLoading && rows.length === 0 ? (
          <CanopyEmptyState
            headline='No NFTs or SFTs owned!'
            description='Your NFTs and SFTs will appear here.'
          />
        ) : (
          <div className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
            {filteredRows.map((nft) => (
              <Card key={nft.identifier} nft={nft} onSelect={setSelected} />
            ))}
          </div>
        )}
        {error && (
          <div role='alert' className='mt-3 text-danger-400'>
            {error}{' '}
            <button type='button' onClick={hasMore ? loadMore : refresh}>
              Retry
            </button>
          </div>
        )}
        {hasMore && (
          <button
            type='button'
            disabled={isLoading}
            onClick={loadMore}
            className='mt-4 self-center rounded-lg border border-canopy-line px-4 py-2 disabled:opacity-50'
          >
            Load more NFTs
          </button>
        )}
        {selected && (
          <NftDetails
            nft={selected}
            explorerAddress={explorerAddress}
            onClose={() => setSelected(null)}
          />
        )}
      </div>
    </AuthRedirectWrapper>
  );
};
