export type { TokenType } from '@multiversx/sdk-dapp/out/types/tokens.types';

/**
 * PartialNftType was in @multiversx/sdk-dapp-form/types/tokens, which was
 * removed entirely in v5. Defined locally based on the v4 shape.
 */
export interface PartialNftType {
  collection?: string;
  identifier?: string;
  ticker?: string;
  nonce?: number | string;
  decimals?: number;
  name?: string;
  type?: string;
  balance?: string;
  amount?: string;
}

/**
 * PartialTokenType was in @multiversx/sdk-dapp-form, which was removed entirely
 * in v5. Defined locally based on the v4 shape.
 */
export interface PartialTokenType {
  identifier?: string;
  name?: string;
  ticker?: string;
  decimals?: number;
  type?: string;
  balance?: string;
  media?: string;
  url?: string;
  thumbnailUrl?: string;
}