import {
  useGetApplicationsCountQuery,
  useGetNetworkStatsQuery,
  useGetTokensCountQuery
} from 'redux/endpoints';

const formatNumber = (value: number | undefined) =>
  value === undefined ? '—' : value.toLocaleString('en-US');

export const NetworkStatsPanel = () => {
  const { data: stats } = useGetNetworkStatsQuery();
  const { data: tokensCount } = useGetTokensCountQuery();
  const { data: applicationsCount } = useGetApplicationsCountQuery();

  return (
    <div className='grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]'>
      <div className='rounded-low bg-neutral-950 p-4'>
        <p className='text-xs text-neutral-500'>Total Transactions</p>
        <p className='text-2xl font-semibold text-neutral-100'>
          {formatNumber(stats?.transactions)}
        </p>
      </div>
      <div className='rounded-low bg-neutral-950 p-4'>
        <p className='text-xs text-neutral-500'>Total Accounts</p>
        <p className='text-2xl font-semibold text-neutral-100'>
          {formatNumber(stats?.accounts)}
        </p>
      </div>
      <div className='flex gap-3'>
        <div className='rounded-low bg-neutral-950 p-4'>
          <p className='text-xs text-neutral-500'>Tokens</p>
          <p className='text-lg font-semibold text-neutral-100'>
            {formatNumber(tokensCount)}
          </p>
        </div>
        <div className='rounded-low bg-neutral-950 p-4'>
          <p className='text-xs text-neutral-500'>Applications</p>
          <p className='text-lg font-semibold text-neutral-100'>
            {formatNumber(applicationsCount)}
          </p>
        </div>
      </div>
      <div className='rounded-low bg-neutral-950 p-4 text-sm text-neutral-400 sm:col-span-3'>
        MultiversX is a highly scalable, secure and decentralized blockchain
        network created to enable radically new applications for users,
        businesses, society, and the new metaverse frontier
        <a
          href='https://multiversx.com/'
          target='_blank'
          rel='noreferrer'
          className='ml-2 text-brand hover:underline'
        >
          Visit multiversx.com →
        </a>
      </div>
    </div>
  );
};
