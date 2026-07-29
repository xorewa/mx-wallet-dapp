export enum SendTypeEnum {
  esdt = 'ESDT',
  nft = 'NFT'
}

export interface TokenOptionType {
  label: string;
  value: string;
}

export interface DrwaTokenPolicyType {
  regulated: boolean;
  globalPause: boolean;
}

export interface DrwaTokenType {
  drwa?: DrwaTokenPolicyType;
}
