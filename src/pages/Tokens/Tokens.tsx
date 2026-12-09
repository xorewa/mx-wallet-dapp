import { useMemo, useState } from 'react';
import {
  faSort,
  faSortDown,
  faSortUp
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { useNavigate } from 'react-router-dom';
import { MxLink } from 'components/MxLink';
import { useAccountAssetPages } from 'hooks/useAccountAssetPages/useAccountAssetPages';
import { TokenType, useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount } from 'lib/sdkDappUtils';
import { DataTestIdsEnum, SearchParamsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetEconomicsQuery } from 'redux/endpoints';
import { DrwaTokenPolicyType } from 'types';
import { sendRouteBuilder } from 'utils/routes';
import { AuthRedirectWrapper } from 'wrappers';

type SortKey = 'ticker' | 'holdings';
type SortDirection = 'asc' | 'desc';
type TypeFilter = 'all' | 'fungible' | 'meta' | 'drwa';

const formatUsd = (value: number) =>
  `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

// mx-api-service's real /accounts/{address}/tokens response (queried with
// includeMetaESDT: true, confirmed in tokens.endpoint.ts) does carry `type`
// and, for a Meta-ESDT, `nonce` -- @multiversx/sdk-dapp's own TokenType
// just doesn't declare them. Read through a local extension instead of
// dropping real fields the API actually returns.
type TokenApiRow = TokenType & {
  type?: string;
  nonce?: number;
  drwa?: DrwaTokenPolicyType;
};

export const Tokens = () => {
  const navigate = useNavigate();
  const { websocketEvent, address, account } = useGetAccountInfo();
  const {
    network: { egldLabel, decimals, apiAddress }
  } = useGetNetworkConfig();
  const {
    rows: tokens,
    isLoading,
    hasMore,
    error,
    loadMore,
    refresh
  } = useAccountAssetPages<TokenApiRow>({
    apiAddress,
    address,
    kind: 'tokens',
    refreshKey: websocketEvent
  });
  const { data: economics } = useGetEconomicsQuery();
  const [sortKey, setSortKey] = useState<SortKey>('holdings');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const numDecimals = decimals ? Number(decimals) : 18;
  const egldPrice = economics?.price ?? 0;
  const egldBalanceNumber = parseFloat(
    formatAmount({
      input: account.balance,
      decimals: numDecimals,
      digits: 4,
      showLastNonZeroDecimal: true
    })
  );
  const egldUsdValue = egldBalanceNumber * egldPrice;

  const rows = useMemo(() => {
    // The native balance isn't part of the ESDT /tokens list — it's
    // prepended here as a synthetic row, matching how the reference wallet
    // shows it as the first entry.
    const egldRow = {
      identifier: egldLabel,
      ticker: egldLabel,
      isNative: true,
      isMetaEsdt: false,
      isDrwa: false,
      nonce: undefined as number | undefined,
      subtitle: egldPrice > 0 ? formatUsd(egldPrice) : 'N/A',
      balanceNumber: egldBalanceNumber,
      hasPriceFeed: egldPrice > 0,
      usdValue: egldUsdValue,
      logo: undefined as string | undefined
    };

    // Bug #14e, corrected: only the native token has a real price source
    // (economics.price). Every ESDT row honestly says so instead of
    // carrying a fabricated usdValue: 0 that read as "worthless."
    const esdtRows = tokens.map((token) => {
      const tokenDecimals = token.decimals ?? numDecimals;
      const balanceNumber = parseFloat(
        formatAmount({
          input: token.balance ?? '0',
          decimals: tokenDecimals,
          digits: 4,
          showLastNonZeroDecimal: true
        })
      );
      const isMetaEsdt = token.type === 'MetaESDT';
      const isDrwa = Boolean(token.drwa?.regulated);

      return {
        identifier: token.identifier,
        ticker: token.ticker ?? token.identifier,
        isNative: false,
        isMetaEsdt,
        isDrwa,
        nonce: isMetaEsdt ? token.nonce : undefined,
        // DRWA rows foreground real provenance (issued via RWAplatform's
        // own on-chain issuance flow, not a guess); every other unpriced
        // row states why its value column reads "--" instead of $0.00.
        subtitle: isDrwa
          ? 'created on RWAplatform'
          : `${tokenDecimals} decimals · no price feed`,
        balanceNumber,
        hasPriceFeed: false,
        usdValue: 0,
        logo: token.assets?.svgUrl
      };
    });

    return [egldRow, ...esdtRows];
  }, [
    tokens,
    egldBalanceNumber,
    egldUsdValue,
    egldPrice,
    egldLabel,
    numDecimals
  ]);

  const filteredRows = rows.filter((row) => {
    if (typeFilter === 'drwa') {
      return row.isDrwa;
    }
    if (typeFilter === 'meta') {
      return row.isMetaEsdt;
    }
    if (typeFilter === 'fungible') {
      return !row.isMetaEsdt;
    }
    return true;
  });

  const totalValue = rows.reduce((sum, row) => sum + row.usdValue, 0);
  const pricedCount = rows.filter((row) => row.hasPriceFeed).length;
  const drwaCount = rows.filter((row) => row.isDrwa).length;
  // Native/Meta-ESDT/ESDT are the three real categories the mockup's "N
  // types" line counts -- DRWA is an orthogonal flag (its own filter pill),
  // not a fourth type bucket.
  const typeCount = new Set(
    rows.map((row) =>
      row.isNative ? 'native' : row.isMetaEsdt ? 'meta' : 'fungible'
    )
  ).size;

  const sortedRows = [...filteredRows].sort((a, b) => {
    const diff =
      sortKey === 'ticker'
        ? a.ticker.localeCompare(b.ticker)
        : a.balanceNumber - b.balanceNumber;

    return sortDirection === 'asc' ? diff : -diff;
  });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection('desc');
    }
  };

  const handleSend = (identifier: string) => {
    navigate(
      sendRouteBuilder({
        [SearchParamsEnum.tokenId]: identifier
      })
    );
  };

  const SortHeader = ({
    label,
    sortKeyValue
  }: {
    label: string;
    sortKeyValue: SortKey;
  }) => (
    <button
      className='flex items-center justify-end gap-1 text-canopy-offDim hover:text-canopy-off'
      onClick={() => handleSort(sortKeyValue)}
      type='button'
    >
      {label}
      <FontAwesomeIcon
        icon={
          sortKey === sortKeyValue
            ? sortDirection === 'asc'
              ? faSortUp
              : faSortDown
            : faSort
        }
        className='h-2.5 w-2.5'
      />
    </button>
  );

  const filterPillClassName = (active: boolean, gold = false) =>
    classNames(
      'rounded-full border px-3.5 py-2 text-[13px] font-medium',
      active
        ? gold
          ? 'border-canopy-gold/40 text-canopy-gold'
          : 'border-canopy-forestDim bg-canopy-forest/[0.14] text-success-400'
        : 'border-canopy-lineStrong text-canopy-offDim hover:text-canopy-off'
    );

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col font-canopySans text-canopy-off'>
        <div className='mb-5 flex items-end justify-between gap-4'>
          <div>
            <h1 className='text-[28px] font-semibold text-canopy-off'>
              Tokens
            </h1>
            <p className='mt-1.5 text-sm text-canopy-offDim'>
              {rows.length} holdings · {typeCount} type
              {typeCount === 1 ? '' : 's'} · {pricedCount} with a live price
              {hasMore ? ' · more available' : ''}
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <button
              type='button'
              onClick={() => setTypeFilter('all')}
              className={filterPillClassName(typeFilter === 'all')}
            >
              All
            </button>
            <button
              type='button'
              onClick={() => setTypeFilter('fungible')}
              className={filterPillClassName(typeFilter === 'fungible')}
            >
              Fungible
            </button>
            <button
              type='button'
              onClick={() => setTypeFilter('meta')}
              className={filterPillClassName(typeFilter === 'meta')}
            >
              Meta
            </button>
            {drwaCount > 0 && (
              <button
                type='button'
                onClick={() => setTypeFilter('drwa')}
                className={filterPillClassName(typeFilter === 'drwa', true)}
              >
                DRWA <span className='opacity-70'>{drwaCount}</span>
              </button>
            )}
            <MxLink
              className='rounded-[8px] bg-brand px-4 py-2 text-[13px] font-semibold text-neutral-900 hover:opacity-90'
              data-testid={DataTestIdsEnum.issueTokenBtn}
              to={RouteNamesEnum.issueToken}
            >
              New token
            </MxLink>
          </div>
        </div>

        <div className='mb-4 flex items-center gap-6 rounded-[14px] border border-canopy-line bg-canopy-bg2 px-6 py-[22px]'>
          <div>
            <div className='font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim'>
              Priced holdings
            </div>
            <div className='mt-1.5 text-[28px] font-semibold text-canopy-off'>
              {formatUsd(totalValue)}
            </div>
          </div>
          <div className='h-11 w-px shrink-0 bg-canopy-line' />
          <div className='flex-1'>
            <div className='flex h-2.5 overflow-hidden rounded-full bg-canopy-bg3'>
              <span className='block w-full bg-brand' />
            </div>
            <div className='mt-2.5 flex flex-wrap gap-x-[18px] gap-y-2 text-[12.5px] text-canopy-offDim'>
              <span className='flex items-center gap-[7px]'>
                <span className='h-2 w-2 rounded-full bg-brand' />
                <span className='text-canopy-off'>{egldLabel}</span>100%
              </span>
              {rows.length > 1 && (
                <span className='flex items-center gap-[7px]'>
                  <span className='h-2 w-2 rounded-full bg-neutral-700' />
                  {rows
                    .filter((row) => !row.hasPriceFeed)
                    .map((row) => row.ticker)
                    .join(', ')}{' '}
                  — no price feed
                </span>
              )}
            </div>
          </div>
        </div>

        <div className='rounded-[14px] border border-canopy-line bg-canopy-bg2'>
          <div className='grid grid-cols-[2fr_1fr_1fr_90px] gap-4 border-b border-canopy-line px-5 py-3 font-canopyMono text-[11px] uppercase tracking-[0.06em] text-canopy-offDim'>
            <SortHeader label='Asset' sortKeyValue='ticker' />
            <span className='text-right'>Balance</span>
            <SortHeader label='Value' sortKeyValue='holdings' />
            <span />
          </div>
          <div>
            {sortedRows.map((row) => (
              <div
                key={row.identifier}
                className='grid grid-cols-[2fr_1fr_1fr_90px] items-center gap-4 border-b border-canopy-line px-5 py-[13px] text-sm last:border-b-0'
              >
                <div className='flex items-center gap-3'>
                  {row.logo ? (
                    <img
                      src={row.logo}
                      alt={row.ticker}
                      className='h-8 w-8 shrink-0 rounded-full'
                    />
                  ) : (
                    <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-canopy-bg3 text-xs font-medium text-canopy-offDim'>
                      {row.ticker.charAt(0)}
                    </span>
                  )}
                  <div className='min-w-0'>
                    <div className='flex items-center gap-2'>
                      <span className='truncate font-medium text-canopy-off'>
                        {row.ticker}
                      </span>
                      {row.isNative && (
                        <span className='shrink-0 rounded-full border border-canopy-lineStrong px-[7px] py-px font-canopyMono text-[10px] uppercase text-canopy-offDim'>
                          Native
                        </span>
                      )}
                      {row.isMetaEsdt && (
                        <span className='shrink-0 rounded-full border border-canopy-lineStrong px-[7px] py-px font-canopyMono text-[10px] uppercase text-canopy-offDim'>
                          Meta-ESDT
                        </span>
                      )}
                      {row.isDrwa && (
                        <span className='shrink-0 rounded-full border border-canopy-gold/40 bg-canopy-gold/[0.12] px-[7px] py-px font-canopyMono text-[10px] uppercase text-canopy-gold'>
                          DRWA
                        </span>
                      )}
                    </div>
                    <div className='truncate font-canopyMono text-xs text-canopy-offDim'>
                      {row.isMetaEsdt && row.nonce !== undefined
                        ? `nonce ${row.nonce} · ${row.subtitle}`
                        : row.subtitle}
                    </div>
                  </div>
                </div>
                <div className='text-right text-canopy-off'>
                  {row.balanceNumber.toLocaleString('en-US', {
                    maximumFractionDigits: 4
                  })}
                </div>
                <div className='text-right'>
                  {row.hasPriceFeed ? (
                    <span className='text-canopy-off'>
                      {formatUsd(row.usdValue)}
                    </span>
                  ) : (
                    <span className='text-canopy-offDim'>—</span>
                  )}
                </div>
                <div className='text-right'>
                  <button
                    type='button'
                    onClick={() => handleSend(row.identifier)}
                    className='rounded-[8px] border border-canopy-lineStrong px-3 py-1.5 text-[13px] font-medium text-canopy-off hover:bg-canopy-bg3'
                  >
                    Send
                  </button>
                </div>
              </div>
            ))}
            {!isLoading && sortedRows.length === 0 && (
              <div className='px-5 py-8 text-center text-sm text-canopy-offDim'>
                No tokens owned! Your tokens will appear here.
              </div>
            )}
          </div>
        </div>
        {error && (
          <div role='alert' className='mt-3 text-danger-400'>
            {error}{' '}
            <button type='button' onClick={hasMore ? loadMore : refresh}>
              Retry
            </button>
          </div>
        )}
        {hasMore && (
          <button
            type='button'
            disabled={isLoading}
            onClick={loadMore}
            className='mt-4 self-center rounded-lg border border-canopy-line px-4 py-2 disabled:opacity-50'
          >
            Load more tokens
          </button>
        )}
      </div>
    </AuthRedirectWrapper>
  );
};
