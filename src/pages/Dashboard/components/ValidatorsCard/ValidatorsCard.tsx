import { MxLink } from 'components/MxLink';
import { useGetNetworkConfig } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';

// Staking/validator data has no adapter wired yet (fork returns []), so this
// shows honest zero values rather than fabricated numbers.
export const ValidatorsCard = () => {
  const { network } = useGetNetworkConfig();

  return (
    <div className='rounded-medium bg-neutral-825 p-6'>
      <div className='flex items-center justify-between'>
        <h2 className='text-xl font-medium text-neutral-100'>Validators</h2>
        <MxLink
          to={RouteNamesEnum.validate}
          className='rounded-low bg-neutral-800 px-3 py-1.5 text-xs text-neutral-200 hover:bg-neutral-700'
        >
          Open Dashboard
        </MxLink>
      </div>

      <div className='mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2'>
        <div className='rounded-low bg-neutral-900 p-4'>
          <p className='text-sm text-neutral-500'>Active Validators</p>
          <p className='text-lg text-neutral-100'>0 Nodes</p>
        </div>
        <div className='rounded-low bg-neutral-900 p-4'>
          <p className='text-sm text-neutral-500'>Your Validator Stake</p>
          <p className='text-lg text-neutral-100'>0 {network.egldLabel}</p>
        </div>
      </div>
    </div>
  );
};
