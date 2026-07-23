import { useGetAccountInfo } from 'lib';

// Fiat on-ramp providers — V1 constraint: only show providers that are actually integrated.
// Currently NO provider is integrated (no API keys configured). This page is a placeholder
// showing the structure. When a provider (MoonPay/Simplex/Transak) is configured,
// their widget URL/iframe goes here.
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
    <div className='flex flex-col gap-4 p-4'>
      <h2 className='text-xl font-medium text-gray-800'>Buy xEGLD</h2>

      <p className='text-sm text-gray-500'>
        Buy xEGLD directly to your wallet address using a fiat on-ramp provider.
      </p>

      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        {ON_RAMP_PROVIDERS.map((provider) => (
          <div
            key={provider.name}
            className={`rounded-xl border p-6 ${
              provider.enabled
                ? 'border-blue-200 bg-blue-50'
                : 'border-gray-200 bg-gray-50 opacity-60'
            }`}
          >
            <h3 className='text-lg font-medium text-gray-800'>
              {provider.name}
              {!provider.enabled && (
                <span className='ml-2 rounded bg-gray-200 px-2 py-0.5 text-xs text-gray-600'>
                  Coming soon
                </span>
              )}
            </h3>
            <p className='mt-2 text-sm text-gray-600'>
              {provider.description}
            </p>
            <button
              disabled={!provider.enabled}
              className={`mt-4 w-full rounded-lg py-2 text-sm font-medium ${
                provider.enabled
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'cursor-not-allowed bg-gray-300 text-gray-500'
              }`}
            >
              {provider.enabled ? `Buy via ${provider.name}` : 'Not available'}
            </button>
          </div>
        ))}
      </div>

      <div className='mt-4 rounded-lg bg-gray-100 p-4 text-sm text-gray-600'>
        <strong>Destination wallet:</strong> {address || 'Not connected'}
      </div>
    </div>
  );
};
