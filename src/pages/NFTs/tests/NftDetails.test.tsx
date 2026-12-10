import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NftApiRow, NftDetails, safeAssetUrl } from '../NftDetails';

const nft = {
  identifier: 'ART-abcdef-01',
  collection: 'ART-abcdef',
  name: 'Artwork',
  type: 'SemiFungibleESDT',
  nonce: 1,
  creator: 'creator',
  balance: '9007199254740993',
  royalties: 5,
  attributes: 'YWJj',
  supply: '10000000000000000',
  tags: ['art'],
  metadata: {
    description: 'Sample art',
    fileUri: 'https://example.test/image.png'
  },
  uris: ['javascript:alert(1)', 'https://example.test/image.png']
} as unknown as NftApiRow;
const explorerAddress = 'https://explorer.example.test';
it('exposes precise balance, metadata, creator and send route with no unsafe links', () => {
  const onClose = jest.fn();
  const { unmount } = render(
    <MemoryRouter>
      <NftDetails
        nft={nft}
        explorerAddress={explorerAddress}
        onClose={onClose}
      />
    </MemoryRouter>
  );
  expect(screen.getByRole('dialog')).toBeTruthy();
  expect(screen.getByText('9007199254740993')).toBeTruthy();
  expect(screen.getByText('creator')).toBeTruthy();
  expect(screen.getByText('5%')).toBeTruthy();
  expect(screen.getByText('YWJj')).toBeTruthy();
  expect(screen.getByText('Sample art')).toBeTruthy();
  expect(screen.getAllByText(/Metadata URI/)).toHaveLength(1);
  expect(screen.getByText('View in explorer').getAttribute('href')).toBe(
    explorerAddress + '/nfts/' + nft.identifier
  );
  expect(screen.getByText('Send').getAttribute('href')).toBe(
    '/send?tokenId=ART-abcdef-01&isNFT=true'
  );
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByLabelText('Close NFT details'));
  expect(onClose).toHaveBeenCalledTimes(2);
  unmount();
});
it('retains regulated-token pause enforcement and rejects unsafe media schemes', () => {
  const paused = {
    ...nft,
    drwa: { regulated: true, globalPause: true }
  } as NftApiRow;
  render(
    <MemoryRouter>
      <NftDetails
        nft={paused}
        explorerAddress={explorerAddress}
        onClose={jest.fn()}
      />
    </MemoryRouter>
  );
  expect(screen.getByRole('status').textContent).toContain('globally paused');
  expect(screen.queryByText('Send')).toBeNull();
  for (const url of [
    undefined,
    'bad',
    'javascript:alert(1)',
    'https://user:password@example.test',
    'data:text/html,x'
  ])
    expect(safeAssetUrl(url)).toBeUndefined();
  expect(safeAssetUrl('https://example.test/image.png')).toBe(
    'https://example.test/image.png'
  );
});

it('handles minimal NFT metadata and safe thumbnail without requiring optional API attributes', () => {
  const simple = {
    identifier: nft.identifier,
    type: 'NonFungibleESDT',
    name: '',
    balance: null,
    media: [{ thumbnailUrl: 'https://example.test/art.png' }]
  } as unknown as NftApiRow;
  const onClose = jest.fn();
  const { rerender } = render(
    <MemoryRouter>
      <NftDetails nft={simple} explorerAddress='' onClose={onClose} />
    </MemoryRouter>
  );
  expect(screen.getByRole('heading').textContent).toBe(nft.identifier);
  expect(screen.getByRole('img').getAttribute('src')).toBe(
    'https://example.test/art.png'
  );
  expect(screen.getByText('1')).toBeTruthy();
  expect(screen.queryByText('View in explorer')).toBeNull();
  expect(screen.queryByRole('status')).toBeNull();
  fireEvent.keyDown(window, { key: 'Tab' });
  expect(onClose).not.toHaveBeenCalled();
  rerender(
    <MemoryRouter>
      <NftDetails
        nft={{ ...simple, type: nft.type }}
        explorerAddress=''
        onClose={onClose}
      />
    </MemoryRouter>
  );
  expect(screen.getByText('Unavailable')).toBeTruthy();
  rerender(
    <MemoryRouter>
      <NftDetails
        nft={{ ...simple, type: 'NonFungibleESDTv2' } as unknown as NftApiRow}
        explorerAddress=''
        onClose={onClose}
      />
    </MemoryRouter>
  );
  expect(screen.getByText('1')).toBeTruthy();
});
