import { useState } from 'react';
import { faImage } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { NftEnumType } from 'lib/sdkDapp';
import { PartialNftType } from 'lib/sdkDappForm';
import { CollectionTypeByNftEnum } from 'localConstants';
import { DrwaTokenPolicyType } from 'types';

// The real /nfts response includes `drwa` (confirmed on the SDK's own raw
// NftType) but sdk-dapp-form's PartialNftType doesn't declare it -- same gap
// as TokenType in Tokens.tsx, same fix: read through a local extension
// rather than dropping a real field the API actually returns.
type NftApiRow = PartialNftType & { drwa?: DrwaTokenPolicyType };

export const NFTRow = ({ nft }: { nft: NftApiRow }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const nftType =
    CollectionTypeByNftEnum[nft.type as NftEnumType]?.toUpperCase();
  const thumbnailUrl = nft.media?.[0]?.thumbnailUrl;
  const showImage = Boolean(thumbnailUrl) && !imageFailed;
  const isDrwa = Boolean(nft.drwa?.regulated);

  const balance = nft.balance ? Number(nft.balance) : 1;
  const hasQuantity = balance > 1;

  return (
    <div className='w-[176px] overflow-hidden rounded-[10px] border border-canopy-line bg-canopy-bg3'>
      {showImage ? (
        <img
          src={thumbnailUrl}
          alt={`${nft.identifier} ${nftType} Image`}
          onError={() => setImageFailed(true)}
          className='h-[150px] w-full object-cover'
        />
      ) : (
        <div
          role='img'
          aria-label={`${nft.identifier} ${nftType} — image unavailable`}
          className='flex h-[150px] w-full items-center justify-center text-canopy-offDim'
          style={{
            background:
              'repeating-linear-gradient(45deg, #16281D, #16281D 6px, #0F1B14 6px, #0F1B14 12px)'
          }}
        >
          <FontAwesomeIcon icon={faImage} className='h-5 w-5' />
        </div>
      )}
      <div className='p-3'>
        {/* Quantity is its own suffix, not folded into a combined string
            (bug #11 -- used to render "1 Grove #24" as one line, making
            balance and name visually indistinguishable). Only shown for
            SFTs (balance > 1); a standard 1-of-1 NFT has nothing to state
            here. */}
        <div className='flex items-center gap-1.5'>
          <div className='truncate text-sm font-medium text-canopy-off'>
            {nft.name}
            {hasQuantity && ` ×${balance}`}
          </div>
          {isDrwa && (
            <span className='shrink-0 rounded-full border border-canopy-gold/40 bg-canopy-gold/10 px-[7px] py-px font-canopyMono text-[10px] uppercase text-canopy-gold'>
              DRWA
            </span>
          )}
        </div>
        <div className='mt-0.5 truncate font-canopyMono text-[11px] text-canopy-offDim'>
          {nft.identifier} · {nftType}
        </div>
      </div>
    </div>
  );
};
