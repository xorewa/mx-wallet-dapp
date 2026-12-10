import { act, renderHook } from '@testing-library/react';
import { UserSecretKey } from '@multiversx/sdk-core';
import { NftEnumType } from 'lib/sdkDapp';
import { CollectionTypeByNftEnum } from 'localConstants/nfts/collectionTypeByNft.enum';
import {
  CollectionForIssuance,
  findMintableCollection,
  isRegulatedCollection
} from '../helpers/collectionIssuance';
import { useIssueNftForm } from '../hooks/useIssueNftForm';

const mockAddress = UserSecretKey.generate()
  .generatePublicKey()
  .toAddress()
  .toBech32();
const standard = {
  name: 'Ordinary',
  collection: 'ART-abcdef',
  type: 'NonFungibleESDT',
  role: { canCreate: true }
} as unknown as CollectionForIssuance;
const regulated = {
  ...standard,
  name: 'Regulated',
  collection: 'RWA-abcdef',
  drwa: { regulated: true, globalPause: false }
};
let mockCollections: CollectionForIssuance[];
const mockRefetch = jest.fn();
const mockSend = jest.fn();
jest.mock('lib/sdkDapp', () => ({
  useGetAccount: () => ({ address: mockAddress }),
  useGetNetworkConfig: () => ({ network: { chainId: 'LOCAL' } }),
  NftEnumType: {
    NonFungibleESDT: 'NonFungibleESDT',
    SemiFungibleESDT: 'SemiFungibleESDT',
    MetaESDT: 'MetaESDT'
  }
}));
jest.mock('redux/endpoints', () => ({
  useGetCollectionsQuery: () => ({
    data: mockCollections,
    isLoading: false,
    refetch: mockRefetch
  })
}));
jest.mock('hooks', () => ({
  useSendTransactions: () => ({
    sendTransactions: mockSend,
    transactionStatus: 'idle',
    resetTransactionStatus: jest.fn()
  })
}));

const setup = (collection = standard) =>
  renderHook(() =>
    useIssueNftForm({
      initialCollection: {
        label: collection.name,
        value: collection.collection
      }
    })
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockCollections = [standard, regulated];
  mockRefetch.mockResolvedValue({ data: mockCollections, isError: false });
});

it('preserves standard collections, excludes explicitly regulated ones from creation and classifies NFTv2 for display', () => {
  expect(isRegulatedCollection(standard)).toBe(false);
  expect(isRegulatedCollection(regulated)).toBe(true);
  expect(findMintableCollection(mockCollections, standard.collection)).toBe(
    standard
  );
  expect(
    findMintableCollection(mockCollections, regulated.collection)
  ).toBeUndefined();
  expect(findMintableCollection(mockCollections, 'unknown')).toBeUndefined();
  expect(
    findMintableCollection(undefined, standard.collection)
  ).toBeUndefined();
  expect(CollectionTypeByNftEnum[NftEnumType.NonFungibleESDT]).toBe('nft');
  expect(CollectionTypeByNftEnum.NonFungibleESDTv2).toBe('nft');
});

it('prepares the ordinary SDK NFT transaction and grants ordinary roles unchanged', async () => {
  const { result } = setup();
  expect(result.current.collections).toEqual([
    { label: standard.name, value: standard.collection }
  ]);
  await act(async () => {
    await result.current.formik.setFieldValue('name', 'Artwork');
    await result.current.formik.setFieldValue(
      'imageUrl',
      'https://example.test/art.png'
    );
  });
  await act(async () => result.current.formik.submitForm());
  expect(mockRefetch).toHaveBeenCalled();
  expect(mockSend).toHaveBeenCalledTimes(1);
  const tx = mockSend.mock.calls[0][0][0];
  expect(Buffer.from(tx.data).toString()).toMatch(/^ESDTNFTCreate@/);
  await act(async () => result.current.grantCreateRole());
  expect(mockSend).toHaveBeenCalledTimes(2);
  expect(Buffer.from(mockSend.mock.calls[1][0][0].data).toString()).toMatch(
    /^setSpecialRole@/
  );
});

it('refuses creation and role grants on a regulated collection, including a newly regulated stale selection', async () => {
  const { result } = setup();
  mockRefetch.mockResolvedValue({
    data: [{ ...standard, drwa: regulated.drwa }, regulated],
    isError: false
  });
  await act(async () => {
    await result.current.formik.setFieldValue('name', 'Artwork');
  });
  await act(async () => result.current.formik.submitForm());
  await act(async () => result.current.grantCreateRole());
  expect(mockRefetch).toHaveBeenCalledTimes(2);
  expect(mockSend).not.toHaveBeenCalled();
  expect(result.current.creationError).toContain(
    'Regulated assets cannot be created'
  );
});

it('does not sign when collection refresh fails, is missing or returns an error', async () => {
  const { result } = setup();
  await act(async () => result.current.formik.setFieldValue('name', 'Artwork'));
  for (const response of [
    { data: [], isError: false },
    { data: mockCollections, isError: true }
  ]) {
    mockRefetch.mockResolvedValueOnce(response);
    await act(async () => result.current.formik.submitForm());
  }
  mockRefetch.mockRejectedValueOnce(new Error('offline'));
  await act(async () => result.current.grantCreateRole());
  expect(mockRefetch).toHaveBeenCalledTimes(3);
  expect(mockSend).not.toHaveBeenCalled();
  expect(result.current.creationError).toBeTruthy();
});
