import { useEffect, useMemo, useState } from 'react';
import {
  faSort,
  faSortDown,
  faSortUp
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { MxLink } from 'components/MxLink';
import { TokenType, useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount } from 'lib/sdkDappUtils';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetEconomicsQuery, useLazyGetTokensQuery } from 'redux/endpoints';
import { AuthRedirectWrapper } from 'wrappers';

type SortKey = 'ticker' | 'holdings';
type SortDirection = 'asc' | 'desc';

const CHART_COLORS = [
  '#52c48a',
  '#7c5cff',
  '#ff5c8a',
  '#ffb020',
  '#39d98a',
  '#5c9bff'
];

const formatUsd = (value: number) =>
  `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

export const Tokens = () => {
  const { websocketEvent, address, account } = useGetAccountInfo();
  const {
    network: { egldLabel, decimals }
  } = useGetNetworkConfig();
  const [fetchTokens, { data: tokens, isLoading }] = useLazyGetTokensQuery();
  const { data: economics } = useGetEconomicsQuery();
  const [sortKey, setSortKey] = useState<SortKey>('holdings');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  useEffect(() => {
    fetchTokens(address);
  }, [address, websocketEvent]);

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
      subtitle: egldPrice > 0 ? formatUsd(egldPrice) : 'N/A',
      balanceNumber: egldBalanceNumber,
      usdValue: egldUsdValue,
      logo: undefined as string | undefined
    };

    const esdtRows = (tokens ?? []).map((token: TokenType) => {
      const tokenDecimals = token.decimals ?? numDecimals;
      const balanceNumber = parseFloat(
        formatAmount({
          input: token.balance ?? '0',
          decimals: tokenDecimals,
          digits: 4,
          showLastNonZeroDecimal: true
        })
      );

      return {
        identifier: token.identifier,
        ticker: token.ticker ?? token.identifier,
        subtitle: 'N/A',
        balanceNumber,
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

  const totalValue = rows.reduce((sum, row) => sum + row.usdValue, 0);

  const sortedRows = [...rows].sort((a, b) => {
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

  const chartSegments = useMemo(() => {
    if (totalValue <= 0) {
      return [];
    }

    let cumulativePercent = 0;

    return rows
      .filter((row) => row.usdValue > 0)
      .map((row, index) => {
        const percent = (row.usdValue / totalValue) * 100;
        const segment = {
          ticker: row.ticker,
          percent,
          offset: cumulativePercent,
          color: CHART_COLORS[index % CHART_COLORS.length]
        };
        cumulativePercent += percent;
        return segment;
      });
  }, [rows, totalValue]);

  const legendRows = rows.map((row, index) => ({
    ...row,
    percent: totalValue > 0 ? (row.usdValue / totalValue) * 100 : 0,
    color: CHART_COLORS[index % CHART_COLORS.length]
  }));

  const radius = 60;
  const circumference = 2 * Math.PI * radius;

  const SortHeader = ({
    label,
    sortKeyValue
  }: {
    label: string;
    sortKeyValue: SortKey;
  }) => (
    <button
      className='flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-300'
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
        className='h-3 w-3'
      />
    </button>
  );

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col gap-6'>
        <div className='flex items-center justify-between'>
          <h1 className='text-3xl font-semibold text-neutral-100'>Tokens</h1>
          <MxLink
            className='rounded-low bg-brand px-4 py-2 text-sm font-semibold text-neutral-900'
            data-testid={DataTestIdsEnum.issueTokenBtn}
            to={RouteNamesEnum.issueToken}
          >
            Issue Token
          </MxLink>
        </div>

        <div className='rounded-medium bg-neutral-900 p-6'>
          <div className='flex flex-col items-center gap-6 lg:flex-row lg:items-start'>
            <div className='relative flex h-40 w-40 shrink-0 items-center justify-center'>
              <svg viewBox='0 0 140 140' className='h-40 w-40 -rotate-90'>
                <circle
                  cx='70'
                  cy='70'
                  r={radius}
                  fill='none'
                  stroke='#1c3025'
                  strokeWidth='10'
                />
                {chartSegments.map((segment) => (
                  <circle
                    key={segment.ticker}
                    cx='70'
                    cy='70'
                    r={radius}
                    fill='none'
                    stroke={segment.color}
                    strokeWidth='10'
                    strokeDasharray={`${
                      (segment.percent / 100) * circumference
                    } ${circumference}`}
                    strokeDashoffset={-((segment.offset / 100) * circumference)}
                  />
                ))}
              </svg>
              <div className='absolute flex flex-col items-center'>
                <span className='text-xs text-neutral-500'>Total Value</span>
                <span className='text-xl font-semibold text-neutral-100'>
                  {formatUsd(totalValue)}
                </span>
              </div>
            </div>

            <div className='flex flex-1 flex-wrap gap-x-6 gap-y-2'>
              {legendRows.map((row) => (
                <div
                  key={row.identifier}
                  className='flex items-center gap-2 text-xs text-neutral-400'
                >
                  <span
                    className='h-2.5 w-2.5 shrink-0 rounded-full'
                    style={{ backgroundColor: row.color }}
                  />
                  <span className='truncate text-neutral-200'>
                    {row.ticker}
                  </span>
                  <span>{row.percent.toFixed(2)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className='rounded-medium bg-neutral-900'>
          <div className='flex items-center justify-between border-b border-neutral-800 px-6 py-3'>
            <SortHeader label='Ticker' sortKeyValue='ticker' />
            <SortHeader label='Holdings' sortKeyValue='holdings' />
          </div>
          <div>
            {sortedRows.map((row) => (
              <div
                key={row.identifier}
                className='flex items-center justify-between border-b border-neutral-850 px-6 py-4 text-sm last:border-b-0'
              >
                <div className='flex items-center gap-3'>
                  {row.logo ? (
                    <img
                      src={row.logo}
                      alt={row.ticker}
                      className='h-8 w-8 rounded-full'
                    />
                  ) : (
                    <span className='flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800 text-xs text-neutral-400'>
                      {row.ticker.slice(0, 1)}
                    </span>
                  )}
                  <div>
                    <p className='font-semibold text-neutral-100'>
                      {row.ticker}
                    </p>
                    <p className='text-xs text-neutral-500'>{row.subtitle}</p>
                  </div>
                </div>
                <div className='text-right'>
                  <p className='font-semibold text-neutral-100'>
                    {row.balanceNumber.toLocaleString('en-US', {
                      maximumFractionDigits: 4
                    })}
                  </p>
                  <p className='text-xs text-neutral-500'>
                    {formatUsd(row.usdValue)}
                  </p>
                </div>
              </div>
            ))}
            {!isLoading && sortedRows.length === 0 && (
              <div className='px-6 py-8 text-center text-sm text-neutral-500'>
                No tokens owned! Your tokens will appear here.
              </div>
            )}
          </div>
        </div>
      </div>
    </AuthRedirectWrapper>
  );
};
