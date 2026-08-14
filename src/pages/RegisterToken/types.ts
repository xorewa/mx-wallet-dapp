import { TokenOptionType } from 'types';

export enum RegisterTokenFormFieldsEnum {
  contract = 'contract',
  token = 'token'
}

export interface RegisterTokenFormType {
  contract: string;
  token: TokenOptionType;
}
