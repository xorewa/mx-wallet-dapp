import { useEffect, useRef } from 'react';
import { MxLink } from 'components/MxLink';
import { NftType } from 'lib/sdkDapp';
import { PartialNftType } from 'lib/sdkDappForm';
import { SearchParamsEnum } from 'localConstants';
import { getDrwaSendState } from 'pages/Send/helpers/getDrwaSendState';
import { DrwaTokenPolicyType } from 'types';
import { sendRouteBuilder } from 'utils/routes';

export type NftApiRow = PartialNftType &
  Partial<
    Pick<NftType, 'attributes' | 'royalties' | 'metadata' | 'supply' | 'tags'>
  > & { drwa?: DrwaTokenPolicyType };

export const safeAssetUrl = (value?: string) => {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password)
      return url.href;
  } catch {
    // Malformed media URIs are not actionable.
  }
  return undefined;
};

const AttributeRow = ({
  label,
  value
}: {
  label: string;
  value?: string | number;
}) =>
  value === undefined || value === '' ? null : (
    <div className='border-t border-canopy-line py-2'>
      <dt className='text-xs text-canopy-offDim'>{label}</dt>
      <dd className='break-all text-sm'>{value}</dd>
    </div>
  );

export const NftDetails = ({
  nft,
  explorerAddress,
  onClose
}: {
  nft: NftApiRow;
  explorerAddress: string;
  onClose: () => void;
}) => {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', keydown);
    return () => {
      window.removeEventListener('keydown', keydown);
      previous?.focus();
    };
  }, []);
  const policy = getDrwaSendState({
    isDrwaToken: Boolean(nft.drwa?.regulated),
    drwaPolicy: nft.drwa
  });
  const thumbnail = safeAssetUrl(nft.media?.[0]?.thumbnailUrl);
  const explorer = safeAssetUrl(
    explorerAddress.replace(/\/$/, '') +
      '/nfts/' +
      encodeURIComponent(nft.identifier)
  );
  const links = [
    ...new Set(
      [...(nft.uris ?? []), nft.metadata?.fileUri]
        .map(safeAssetUrl)
        .filter((value): value is string => Boolean(value))
    )
  ];
  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4'>
      <section
        role='dialog'
        aria-modal='true'
        aria-labelledby='nft-details-title'
        className='max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[14px] border border-canopy-line bg-canopy-bg2 p-5'
      >
        <div className='flex items-center justify-between gap-2'>
          <h2 id='nft-details-title' className='text-xl font-semibold'>
            {nft.name || nft.identifier}
          </h2>
          <button
            ref={close}
            type='button'
            onClick={onClose}
            aria-label='Close NFT details'
          >
            Close
          </button>
        </div>
        {thumbnail && (
          <img
            src={thumbnail}
            alt={nft.name}
            referrerPolicy='no-referrer'
            className='my-3 max-h-64 w-full object-contain'
          />
        )}
        {nft.metadata?.description && (
          <p className='my-3 break-words text-sm'>{nft.metadata.description}</p>
        )}
        <dl>
          <AttributeRow label='Identifier' value={nft.identifier} />
          <AttributeRow label='Collection' value={nft.collection} />
          <AttributeRow label='Type' value={nft.type} />
          <AttributeRow label='Nonce' value={nft.nonce} />
          <AttributeRow label='Creator' value={nft.creator} />
          <AttributeRow
            label='Balance'
            value={
              nft.balance ??
              (['NonFungibleESDT', 'NonFungibleESDTv2'].includes(nft.type)
                ? '1'
                : 'Unavailable')
            }
          />
          <AttributeRow label='Supply' value={nft.supply} />
          <AttributeRow
            label='Royalties'
            value={
              typeof nft.royalties === 'number'
                ? nft.royalties + '%'
                : undefined
            }
          />
          <AttributeRow label='Attributes (encoded)' value={nft.attributes} />
          <AttributeRow label='Tags' value={nft.tags?.join(', ')} />
        </dl>
        {links.map((url, index) => (
          <a
            key={url}
            href={url}
            target='_blank'
            rel='noopener noreferrer'
            className='block break-all text-brand'
          >
            Metadata URI {index + 1}
          </a>
        ))}
        {policy.notice && (
          <p className='my-3 text-canopy-gold' role='status'>
            {policy.notice}
          </p>
        )}
        <div className='mt-4 flex flex-wrap gap-2'>
          {!policy.isBlocked && (
            <MxLink
              to={sendRouteBuilder({
                [SearchParamsEnum.tokenId]: nft.identifier,
                [SearchParamsEnum.isNFT]: 'true'
              })}
            >
              Send
            </MxLink>
          )}
          {explorer && (
            <a
              href={explorer}
              target='_blank'
              rel='noopener noreferrer'
              className='rounded-lg border border-canopy-line px-3 py-2'
            >
              View in explorer
            </a>
          )}
        </div>
      </section>
    </div>
  );
};
