import classNames from 'classnames';
import { useGetAccountInfo } from 'lib/sdkDapp';

// Fiat on-ramp providers — no provider is actually integrated yet (no API
// keys configured for MoonPay/Simplex/Transak). Shown honestly disabled
// rather than faking a working "Buy" flow, matching the standing rule
// applied to every other unwired action in this app (see §7.1 of the
// architecture doc).
const ON_RAMP_PROVIDERS = [
  {
    name: 'MoonPay',
    description: 'Buy xEGLD with credit card, bank transfer, or Apple Pay',
    enabled: false
  },
  {
    name: 'Simplex',
    description: 'Buy xEGLD with credit card or bank transfer',
    enabled: false
  },
  {
    name: 'Transak',
    description: 'Buy xEGLD with credit card, bank transfer, or Apple Pay',
    enabled: false
  }
];

export const Buy = () => {
  const { address } = useGetAccountInfo();

  return (
    <div className='flex flex-col gap-4'>
      <p className='text-sm text-neutral-400'>
        Buy xEGLD directly to your wallet address using a fiat on-ramp provider.
      </p>

      <div className='grid gap-4 sm:grid-cols-3'>
        {ON_RAMP_PROVIDERS.map((provider) => (
          <div
            key={provider.name}
            className={classNames(
              'rounded-medium border p-6',
              provider.enabled
                ? 'border-brand/40 bg-neutral-900'
                : 'border-neutral-800 bg-neutral-950 opacity-60'
            )}
          >
            <h3 className='flex items-center gap-2 text-base font-medium text-neutral-100'>
              {provider.name}
              {!provider.enabled && (
                <span className='rounded bg-neutral-800 px-2 py-0.5 text-xs text-neutral-400'>
                  Coming soon
                </span>
              )}
            </h3>
            <p className='mt-2 text-sm text-neutral-500'>
              {provider.description}
            </p>
            <button
              type='button'
              disabled={!provider.enabled}
              className={classNames(
                'mt-4 w-full rounded-low py-2 text-sm font-semibold',
                provider.enabled
                  ? 'bg-brand text-neutral-900'
                  : 'cursor-not-allowed bg-neutral-800 text-neutral-500'
              )}
            >
              {provider.enabled ? `Buy via ${provider.name}` : 'Not available'}
            </button>
          </div>
        ))}
      </div>

      <div className='rounded-low bg-neutral-950 p-4 text-sm text-neutral-400'>
        <span className='font-semibold text-neutral-200'>
          Destination wallet:
        </span>{' '}
        {address || 'Not connected'}
      </div>
    </div>
  );
};
