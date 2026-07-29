export enum IssueTokenFieldsEnum {
  tokenName = 'tokenName',
  tokenTicker = 'tokenTicker',
  numDecimals = 'numDecimals',
  mintedValue = 'mintedValue',
  canFreeze = 'canFreeze',
  canWipe = 'canWipe',
  canPause = 'canPause',
  canChangeOwner = 'canChangeOwner',
  canUpgrade = 'canUpgrade',
  canAddSpecialRoles = 'canAddSpecialRoles',
  regulatedAsset = 'regulatedAsset',
  assetClassification = 'assetClassification',
  auditorAddress = 'auditorAddress',
  basketDescription = 'basketDescription',
  mrvEvidenceUri = 'mrvEvidenceUri'
}

export enum AssetClassificationEnum {
  rwa = 'rwa',
  mrv = 'mrv',
  basket = 'basket'
}
