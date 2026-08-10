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
}

export interface DrwaTokenPolicyType {
  regulated: boolean;
  globalPause: boolean;
}

export interface DrwaTokenType {
  drwa?: DrwaTokenPolicyType;
}
