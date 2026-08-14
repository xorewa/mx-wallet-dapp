import { faDroplet } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSelector } from 'react-redux';
import { FeaturePageLayout } from 'components/Layout/FeaturePageLayout';
import { MxLink } from 'components/MxLink';
import { useGetNetworkConfig } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetFaucetSettingsQuery } from 'redux/endpoints';
import { networkSelector } from 'redux/selectors';

// Real on-ramp providers this fork could plug in -- none are actually
// integrated (no API keys configured for any of them). Shown as plain
// labels, not disabled buttons pretending to be a working flow: a dashed
// chip states "not built yet" on its face, a greyed-out button implies it
// almost works.
const PLANNED_PROVIDERS = ['MoonPay', 'Simplex', 'Transak'];

export const Buy = () => {
  const {
    network: { egldLabel }
  } = useGetNetworkConfig();
  const { activeNetwork } = useSelector(networkSelector);
  const { data: faucetSettings } = useGetFaucetSettingsQuery(undefined, {
    skip: !activeNetwork.faucet
  });

  return (
    <FeaturePageLayout title={`Buy ${egldLabel}`}>
      <p className='mb-[18px] text-[13.5px] leading-[1.6] text-canopy-offDim'>
        No on-ramp is connected on {activeNetwork.name}.{' '}
        {activeNetwork.faucet
          ? 'Use the faucet for test funds instead.'
          : 'This network has no faucet either — acquire funds the way you normally would on it.'}
      </p>

      {activeNetwork.faucet && (
        <div className='flex items-center gap-3.5 rounded-[8px] border border-canopy-line bg-canopy-bg2 p-4'>
          <FontAwesomeIcon
            icon={faDroplet}
            className='h-4 w-4 shrink-0 text-brand'
          />
          <div className='flex-1'>
            <div className='text-sm font-medium text-canopy-off'>Faucet</div>
            <div className='text-[13px] text-canopy-offDim'>
              {faucetSettings?.token
                ? `${faucetSettings.token} every 24 hours`
                : `Test ${egldLabel} every 24 hours`}
            </div>
          </div>
          <MxLink
            className='shrink-0 rounded-[8px] bg-brand px-4 py-2.5 text-[13px] font-semibold text-neutral-900 hover:opacity-90'
            to={RouteNamesEnum.faucet}
          >
            Open faucet
          </MxLink>
        </div>
      )}

      <div className='mt-4 font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim'>
        Planned providers
      </div>
      <div className='mt-2.5 flex flex-wrap gap-2'>
        {PLANNED_PROVIDERS.map((provider) => (
          <span
            key={provider}
            className='rounded-full border border-dashed border-canopy-lineStrong px-3.5 py-1.5 text-[13px] text-canopy-offDim'
          >
            {provider}
          </span>
        ))}
      </div>
    </FeaturePageLayout>
  );
};
