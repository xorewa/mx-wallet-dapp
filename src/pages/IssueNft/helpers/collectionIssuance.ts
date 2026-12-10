import type { CollectionType } from 'lib/sdkDapp';
import type { DrwaTokenType } from 'types';

// The wallet recognizes the same optional regulated-asset metadata it
// already uses for token and NFT holdings. Standard upstream collections
// have no such extension. Native supply authorization remains authoritative.
export type CollectionForIssuance = CollectionType & DrwaTokenType;

export const isRegulatedCollection = (collection: CollectionForIssuance) =>
  collection.drwa?.regulated === true;

export const findMintableCollection = <T extends CollectionForIssuance>(
  collections: readonly T[] | undefined,
  identifier: string
): T | undefined =>
  collections?.find(
    (collection) =>
      collection.collection === identifier && !isRegulatedCollection(collection)
  );
