import {
  Address,
  Transaction,
  TokenManagementTransactionsFactory
} from 'lib/sdkCore';
import { CollectionType, NftEnumType } from 'lib/sdkDapp';

export const getGrantCreateRoleTransaction = ({
  factory,
  owner,
  collection
}: {
  factory: TokenManagementTransactionsFactory;
  owner: Address;
  collection: Pick<CollectionType, 'collection' | 'type'>;
}): Promise<Transaction> => {
  if (collection.type === NftEnumType.NonFungibleESDT) {
    return factory.createTransactionForSettingSpecialRoleOnNonFungibleToken(
      owner,
      {
        user: owner,
        tokenIdentifier: collection.collection,
        addRoleNFTCreate: true,
        addRoleNFTBurn: false,
        addRoleNFTUpdateAttributes: false,
        addRoleNFTAddURI: false,
        addRoleESDTTransferRole: false
      }
    );
  }

  if (collection.type === NftEnumType.MetaESDT) {
    return factory.createTransactionForSettingSpecialRoleOnMetaESDT(owner, {
      user: owner,
      tokenIdentifier: collection.collection,
      addRoleNFTCreate: true,
      addRoleNFTBurn: false,
      addRoleNFTAddQuantity: false,
      addRoleESDTTransferRole: false
    });
  }

  // SFT mints with quantity > 1 are rejected on-chain (esdtNFTCreate builtin
  // function) unless the account also holds ESDTRoleNFTAddQuantity, not just
  // ESDTRoleNFTCreate — grant both here since this form allows quantity > 1
  // only for SemiFungibleESDT collections.
  return factory.createTransactionForSettingSpecialRoleOnSemiFungibleToken(
    owner,
    {
      user: owner,
      tokenIdentifier: collection.collection,
      addRoleNFTCreate: true,
      addRoleNFTBurn: false,
      addRoleNFTAddQuantity: true,
      addRoleESDTTransferRole: false
    }
  );
};
