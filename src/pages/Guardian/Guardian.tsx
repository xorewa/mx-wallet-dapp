import { useState } from 'react';
import { useGetAccountInfo } from 'lib';

type GuardianStatusType = 'inactive' | 'pending' | 'active';

export const Guardian = () => {
  const { address } = useGetAccountInfo();
  const [status, setStatus] = useState<GuardianStatusType>('inactive');
  const [guardianAddress, setGuardianAddress] = useState('');

  const handleActivate = () => {
    if (!guardianAddress) return;
    // TODO: Phase 7+ — send setGuardian SC transaction via sendTransactions()
    // For now this is a UI placeholder showing the flow
    setStatus('pending');
    alert(
      'Guardian activation requires a blockchain transaction.\n' +
      'This will be connected to the signing flow in Phase 7 (initApp migration).'
    );
  };

  const handleDeactivate = () => {
    setStatus('inactive');
    setGuardianAddress('');
  };

  return (
    <div className='flex flex-col gap-4 p-4'>
      <h2 className='text-xl font-medium text-gray-800'>Guardian — On-Chain 2FA</h2>

      <div className={`rounded-xl p-6 shadow ${status === 'active' ? 'bg-green-50' : status === 'pending' ? 'bg-yellow-50' : 'bg-white'}`}>
        <div className='flex items-center gap-3'>
          <div className={`h-3 w-3 rounded-full ${status === 'active' ? 'bg-green-500' : status === 'pending' ? 'bg-yellow-500' : 'bg-gray-300'}`} />
          <span className='text-lg font-medium text-gray-800'>
            {status === 'active' ? 'Guardian Active' : status === 'pending' ? 'Activation Pending' : 'Not Protected'}
          </span>
        </div>
        <p className='mt-2 text-sm text-gray-600'>
          {status === 'active'
            ? 'Your account is protected by a Guardian. Every transaction requires a co-signature from your guardian device.'
            : status === 'pending'
            ? 'Guardian activation is pending. Please wait for the activation period to complete.'
            : 'Enable a guardian to add a second factor (authenticator app) to protect your account. Every transaction will require both your wallet signature AND a guardian co-signature.'}
        </p>
      </div>

      {status === 'inactive' && (
        <div className='rounded-xl bg-white p-6 shadow'>
          <h3 className='mb-4 text-lg font-medium text-gray-800'>Set Up Guardian</h3>

          <div className='flex flex-col gap-3'>
            <label className='text-sm text-gray-600'>Guardian Address</label>
            <input
              type='text'
              value={guardianAddress}
              onChange={(e) => setGuardianAddress(e.target.value)}
              placeholder='erd1...'
              className='rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none'
            />
            <p className='text-xs text-gray-400'>
              Enter the guardian address (typically from an authenticator app).
              The guardian will co-sign all your transactions.
            </p>

            <button
              disabled={!guardianAddress}
              onClick={handleActivate}
              className='rounded-lg bg-blue-600 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50'
            >
              Activate Guardian
            </button>
          </div>

          <div className='mt-6 rounded-lg bg-blue-50 p-4 text-sm text-blue-700'>
            <strong>How it works:</strong>
            <ol className='mt-2 list-decimal pl-5'>
              <li>Register a guardian address on-chain</li>
              <li>Wait for activation period (~20 blocks)</li>
              <li>All future transactions require co-signing</li>
              <li>To disable: initiate unguard (delayed ~20 days)</li>
            </ol>
          </div>
        </div>
      )}

      {status !== 'inactive' && (
        <div className='rounded-xl bg-white p-6 shadow'>
          <h3 className='mb-4 text-lg font-medium text-gray-800'>Manage Guardian</h3>
          <dl className='grid grid-cols-2 gap-4 text-sm'>
            <dt className='text-gray-500'>Guardian Address:</dt>
            <dd className='break-all text-gray-900'>{guardianAddress || 'Pending...'}</dd>
            <dt className='text-gray-500'>Protected Account:</dt>
            <dd className='break-all text-gray-900'>{address}</dd>
            <dt className='text-gray-500'>Status:</dt>
            <dd className='capitalize text-gray-900'>{status}</dd>
          </dl>
          <button
            onClick={handleDeactivate}
            className='mt-4 rounded-lg bg-red-100 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-200'
          >
            Initiate Unguard (20-day delay)
          </button>
        </div>
      )}

      <div className='text-center'>
        <a
          href='https://docs.multiversx.com/developers/guard-accounts/'
          target='_blank'
          rel='noopener noreferrer'
          className='text-xs text-blue-500 hover:underline'
        >
          Learn more about Guardian accounts →
        </a>
      </div>
    </div>
  );
};
