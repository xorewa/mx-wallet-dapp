export enum SendTypeEnum {
  esdt = 'ESDT',
  nft = 'NFT'
}

export interface TokenOptionType {
  label: string;
  value: string;
  // Optional -- only meaningful for a merged ESDT+NFT option list (Send's
  // unified token dropdown). Other consumers (RegisterToken, SovereignTransfer)
  // build single-type lists and never set this.
  isNFT?: boolean;
  // Optional short type label shown next to the option (e.g. "fungible",
  // "collection") -- used by TokenPickerButton when a merged list no longer
  // has a separate type toggle to signal what's being picked (RegisterToken).
  meta?: string;
}

export interface DrwaTokenPolicyType {
  regulated: boolean;
  globalPause: boolean;
}

export interface DrwaTokenType {
  drwa?: DrwaTokenPolicyType;
}
