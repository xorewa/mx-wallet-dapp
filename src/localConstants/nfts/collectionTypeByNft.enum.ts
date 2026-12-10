import { NftEnumType } from 'lib/sdkDapp';

export const CollectionTypeByNftEnum = {
  [NftEnumType.SemiFungibleESDT]: 'sft',
  [NftEnumType.NonFungibleESDT]: 'nft',
  NonFungibleESDTv2: 'nft',
  [NftEnumType.MetaESDT]: 'meta'
};
