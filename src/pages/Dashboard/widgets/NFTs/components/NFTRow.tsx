import { MouseEvent, useState } from 'react';
import { faArrowUp, faImage } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useNavigate } from 'react-router-dom';
import { NftEnumType } from 'lib/sdkDapp';
import { PartialNftType } from 'lib/sdkDappForm';
import { CollectionTypeByNftEnum, SearchParamsEnum } from 'localConstants';
import { sendRouteBuilder } from 'utils/routes';

export const NFTRow = ({ nft }: { nft: PartialNftType }) => {
  const navigate = useNavigate();
  const [imageFailed, setImageFailed] = useState(false);
  const nftType =
    CollectionTypeByNftEnum[nft.type as NftEnumType]?.toUpperCase();
  const thumbnailUrl = nft.media?.[0]?.thumbnailUrl;
  const showImage = Boolean(thumbnailUrl) && !imageFailed;

  const handleSend = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    navigate(
      sendRouteBuilder({
        [SearchParamsEnum.tokenId]: nft.identifier,
        [SearchParamsEnum.isNFT]: 'true'
      })
    );
  };

  return (
    <div className='bg-neutral-825 rounded-lg w-48'>
      {showImage ? (
        <img
          src={thumbnailUrl}
          alt={`${nft.identifier} ${nftType} Image`}
          onError={() => setImageFailed(true)}
          className='w-full h-48 object-cover rounded-lg'
        />
      ) : (
        <div
          role='img'
          aria-label={`${nft.identifier} ${nftType} — image unavailable`}
          className='flex h-48 w-full flex-col items-center justify-center gap-2 rounded-lg bg-neutral-900 text-neutral-600'
        >
          <FontAwesomeIcon icon={faImage} className='h-8 w-8' />
          <span className='text-[11px] text-neutral-500'>
            No preview available
          </span>
        </div>
      )}
      <div className='mt-2 p-4'>
        <div className='flex flex-row justify-between align-middle'>
          <div className='text-lg text-neutral-100'>
            {nft.balance ?? '1'} {nft.name}
          </div>
          <div className='text-neutral-100 text-xs my-auto'>{nftType}</div>
        </div>
        <div className='flex items-center justify-between mt-1'>
          <div className='text-xs text-neutral-500'>{nft.collection}</div>
          <button
            className='text-neutral-900 rounded bg-brand px-2 py-1'
            data-testid={`send-${nft.identifier}`}
            onClick={handleSend}
          >
            <FontAwesomeIcon icon={faArrowUp} />
          </button>
        </div>
      </div>
    </div>
  );
};
