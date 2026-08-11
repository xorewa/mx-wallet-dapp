import { TokenOptionType } from 'types';

export enum SovereignTransferFormFieldsEnum {
  amount = 'amount',
  contract = 'contract',
  receiver = 'receiver',
  token = 'token',
  tokens = 'tokens'
}

export interface SovereignTransferTokenType {
  amount: string;
  token: TokenOptionType;
}

export interface SovereignTransferFormType {
  contract: string;
  receiver: string;
  tokens: SovereignTransferTokenType[];
}
