import { useEffect, useState } from 'react';
import { MxLink, OutputContainer } from 'components';
import { useGetAccountInfo } from 'lib';
import { DataTestIdsEnum } from 'localConstants';
import { useLazyGetTokensQuery } from 'redux/endpoints';
import { routeNames } from 'routes';
import { TokenType } from 'types';
import { formatAmount } from 'lib';

export const Tokens = () => {
  const { websocketEvent, address } = useGetAccountInfo();
  const [fetchTokens, { data: tokens, isLoading }] = useLazyGetTokensQuery();
  const [selectedToken, setSelectedToken] = useState<TokenType | null>(null);

  useEffect(() => {
    fetchTokens(address);
  }, [address, websocketEvent]);

  if (!isLoading && tokens?.length === 0) {
    return (
      <div className='flex flex-col gap-4 p-4'>
        <h2 className='text-xl font-medium text-gray-800'>Tokens</h2>
        <OutputContainer>
          <p className='text-gray-400'>No tokens found</p>
        </OutputContainer>
        <div className='mt-5'>
          <MxLink
            className='inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm text-white'
            data-testid={DataTestIdsEnum.issueTokenBtn}
            to={routeNames.issueToken}
          >
            Issue Token
          </MxLink>
        </div>
      </div>
    );
  }

  return (
    <div
      className='flex flex-col gap-4 p-4'
      data-testid={DataTestIdsEnum.tokensPage}
    >
      <div className='flex items-center justify-between'>
        <h2 className='text-xl font-medium text-gray-800'>Tokens</h2>
        <MxLink
          className='inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm text-white'
          to={routeNames.issueToken}
        >
          Issue Token
        </MxLink>
      </div>

      <OutputContainer isLoading={isLoading} className='p-0'>
        <div className='overflow-hidden rounded-lg bg-white shadow'>
          <table className='w-full divide-y divide-gray-200 table-auto'>
            <thead className='bg-gray-50'>
              <tr>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>
                  Identifier
                </th>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>
                  Balance
                </th>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>
                  Decimals
                </th>
                <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className='divide-y divide-gray-200 bg-white'>
              {tokens?.map((token: TokenType) => (
                <tr
                  key={token.identifier}
                  className='cursor-pointer hover:bg-gray-50'
                  onClick={() => setSelectedToken(token)}
                >
                  <td className='px-4 py-3 text-sm font-medium text-gray-900'>
                    {token.identifier}
                  </td>
                  <td className='px-4 py-3 text-sm text-gray-600'>
                    {formatAmount({
                      value: token.balance,
                      denomination: token.decimals || 0
                    } as any)}
                  </td>
                  <td className='px-4 py-3 text-sm text-gray-600'>
                    {token.decimals ?? 0}
                  </td>
                  <td className='px-4 py-3 text-right'>
                    <MxLink
                      className='inline-block rounded bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-200'
                      to={`${routeNames.send}?token=${token.identifier}`}
                    >
                      Send
                    </MxLink>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </OutputContainer>

      {/* Token detail modal */}
      {selectedToken && (
        <div
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/50'
          onClick={() => setSelectedToken(null)}
        >
          <div
            className='w-full max-w-md rounded-xl bg-white p-6 shadow-xl'
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className='mb-4 text-lg font-medium text-gray-800'>
              {selectedToken.identifier}
            </h3>
            <dl className='grid grid-cols-2 gap-4 text-sm'>
              <dt className='text-gray-500'>Identifier:</dt>
              <dd className='text-gray-900'>{selectedToken.identifier}</dd>
              <dt className='text-gray-500'>Balance:</dt>
              <dd className='text-gray-900'>{selectedToken.balance}</dd>
              <dt className='text-gray-500'>Decimals:</dt>
              <dd className='text-gray-900'>{selectedToken.decimals ?? 0}</dd>
              <dt className='text-gray-500'>Name:</dt>
              <dd className='text-gray-900'>{selectedToken.name ?? '—'}</dd>
              <dt className='text-gray-500'>Ticker:</dt>
              <dd className='text-gray-900'>{selectedToken.ticker ?? '—'}</dd>
            </dl>
            <button
              onClick={() => setSelectedToken(null)}
              className='mt-6 w-full rounded-lg bg-gray-100 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200'
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
