import { useGetNetworkConfig } from 'lib/sdkDapp';

export const StakingCTA = () => {
  const { network } = useGetNetworkConfig();

  return (
    <div className='flex flex-1 flex-col justify-center gap-3 rounded-medium bg-neutral-825 p-6'>
      <h2 className='text-xl font-medium text-neutral-100'>Staking</h2>
      <p className='text-sm text-neutral-500'>
        By staking your {network.egldLabel} you earn rewards and help keep the
        MultiversX Network secure.
      </p>
      <button
        type='button'
        disabled
        title='Coming in a later phase'
        className='w-fit rounded-low bg-brand px-4 py-2 text-sm text-neutral-900 opacity-60 cursor-not-allowed'
      >
        Buy {network.egldLabel}
      </button>
    </div>
  );
};
