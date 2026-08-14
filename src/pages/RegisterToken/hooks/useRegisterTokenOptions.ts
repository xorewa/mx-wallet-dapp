import { useEffect, useMemo } from 'react';
import { useGetTokensWithEgld } from 'hooks';
import { getEgldLabel, NftEnumType, useGetAccountInfo } from 'lib/sdkDapp';
import { useLazyGetCollectionsQuery } from 'redux/endpoints';
import { SendTypeEnum, TokenOptionType } from 'types';

const collectionTypeLabel: Record<string, string> = {
  [NftEnumType.NonFungibleESDT]: 'NFT',
  [NftEnumType.SemiFungibleESDT]: 'SFT',
  [NftEnumType.MetaESDT]: 'Meta-ESDT'
};

// Registration has no separate type toggle -- the account's full holdings
// (tokens and collections alike) are fetched together and merged into one
// picker, same pattern as Send's own unified token dropdown. Both are
// fetched unconditionally now; nothing here is gated on a user-chosen mode.
export const useRegisterTokenOptions = () => {
  const { address, websocketEvent } = useGetAccountInfo();
  const { tokens, isLoading: isLoadingTokens } = useGetTokensWithEgld();
  const [
    fetchCollections,
    { data: collections, isLoading: isLoadingCollections }
  ] = useLazyGetCollectionsQuery();
  const egldLabel = getEgldLabel();

  const getTokenOptionsByType = (type: SendTypeEnum): TokenOptionType[] => {
    let options: TokenOptionType[] = [];

    if (type === SendTypeEnum.nft) {
      options =
        collections?.map((token) => ({
          value: token.ticker,
          label: token.name,
          isNFT: true,
          meta: collectionTypeLabel[token.type] ?? token.type
        })) ?? [];
    } else {
      options = tokens
        .filter((token) => token.identifier !== egldLabel)
        .map((token) => ({
          value: token.identifier,
          label: token.name,
          isNFT: false,
          meta: 'fungible'
        }));
    }

    // Show only tokens/collections with a prefix (e.g. sov-FNG-123456)
    return options.filter((token) => token.value.split('-').length > 2);
  };

  const getTokens = (type: SendTypeEnum) =>
    type === SendTypeEnum.nft ? collections : tokens;

  useEffect(() => {
    fetchCollections(address);
  }, [address, websocketEvent]);

  const tokenOptions = useMemo(
    () => [
      ...getTokenOptionsByType(SendTypeEnum.esdt),
      ...getTokenOptionsByType(SendTypeEnum.nft)
    ],
    [collections, tokens]
  );

  const allTokens = [...tokens, ...(collections || [])].filter(
    (token) => !('identifier' in token) || token.identifier !== egldLabel
  );

  return {
    allTokens,
    getTokenOptionsByType,
    getTokens,
    isLoading: isLoadingTokens || isLoadingCollections,
    tokenOptions
  };
};
