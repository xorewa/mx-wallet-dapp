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

  const semiFungibleRoles = {
    user: owner,
    tokenIdentifier: collection.collection,
    addRoleNFTCreate: true,
    addRoleNFTBurn: false,
    addRoleNFTAddQuantity: false,
    addRoleESDTTransferRole: false
  };

  if (collection.type === NftEnumType.MetaESDT) {
    return factory.createTransactionForSettingSpecialRoleOnMetaESDT(
      owner,
      semiFungibleRoles
    );
  }

  return factory.createTransactionForSettingSpecialRoleOnSemiFungibleToken(
    owner,
    semiFungibleRoles
  );
};
