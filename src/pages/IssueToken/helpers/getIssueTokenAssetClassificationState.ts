import { AssetClassificationEnum } from '../types';

export const getIssueTokenAssetClassificationState = ({
  regulatedAsset,
  assetClassification,
  hasDrwaRegistry,
  hasMrvRegistry
}: {
  regulatedAsset: boolean;
  assetClassification: AssetClassificationEnum;
  hasDrwaRegistry: boolean;
  hasMrvRegistry: boolean;
}) => {
  if (!regulatedAsset) {
    return {
      isPolicyBindingRequired: false,
      isRegistrySupported: true,
      notice: 'Issues a standard MultiversX ESDT token.'
    };
  }

  if (assetClassification === AssetClassificationEnum.rwa) {
    return {
      isPolicyBindingRequired: true,
      isRegistrySupported: hasDrwaRegistry,
      notice: hasDrwaRegistry
        ? 'Issues an ESDT token and binds it to a Dharitri DRWA policy.'
        : 'RWA assets require Dharitri DRWA registry support. This network can issue standard ESDTs only.'
    };
  }

  if (assetClassification === AssetClassificationEnum.basket) {
    return {
      isPolicyBindingRequired: true,
      isRegistrySupported: hasDrwaRegistry,
      notice: hasDrwaRegistry
        ? 'Issues an ESDT token and binds its basket composition to a Dharitri RWA policy.'
        : 'Basket-backed assets require Dharitri RWA registry support. This network can issue standard ESDTs only.'
    };
  }

  return {
    isPolicyBindingRequired: true,
    isRegistrySupported: hasMrvRegistry,
    notice: hasMrvRegistry
      ? 'Issues an ESDT token and binds it to Dharitri MRV evidence and verification policy.'
      : 'MRV-backed assets require Dharitri MRV registry support. This network can issue standard ESDTs only.'
  };
};
