import { useState } from 'react';
import {
  faCircleCheck,
  faCircleXmark
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { SignStepIndicator } from './SignStepIndicator';
import { verifySignaturePayload } from '../helpers';

interface VerifySignaturePropsType {
  onSwitchToSign: () => void;
}

type VerifyState = 'pending' | 'valid' | 'invalid' | 'error';

export const VerifySignature = ({
  onSwitchToSign
}: VerifySignaturePropsType) => {
  const [payload, setPayload] = useState('');
  const [state, setState] = useState<VerifyState>('pending');
  const [errorMessage, setErrorMessage] = useState('');
  const [decoded, setDecoded] = useState<{
    text: string;
    address: string;
  } | null>(null);

  const handleVerify = async () => {
    const result = await verifySignaturePayload(payload);

    if (result.status === 'error') {
      setErrorMessage(result.errorMessage);
      setState('error');
      return;
    }

    if (result.status === 'invalid') {
      setState('invalid');
      return;
    }

    setDecoded({ text: result.text, address: result.address });
    setState('valid');
  };

  const handleClear = () => {
    setPayload('');
    setState('pending');
    setDecoded(null);
    setErrorMessage('');
  };

  const step = state === 'pending' ? 1 : 2;

  return (
    <>
      <SignStepIndicator
        step={step}
        labels={['Input Signature', 'Check Validity']}
      />

      {state === 'pending' && (
        <>
          <div className='text-center'>
            <h1 className='text-xl font-semibold text-neutral-100'>
              Signature Verifying
            </h1>
            <p className='mt-1 text-sm text-neutral-500'>
              Paste in the signature you would like to verify
            </p>
            <button
              type='button'
              onClick={onSwitchToSign}
              className='mt-1 text-sm text-brand hover:underline'
            >
              ...or sign a message
            </button>
          </div>

          <div>
            <p className='mb-1 text-xs text-neutral-500'>Signature to verify</p>
            <textarea
              placeholder='Paste the signature payload here'
              className='h-32 w-full resize-none rounded-low border border-neutral-700 bg-neutral-950 p-3 text-sm text-neutral-200 placeholder-neutral-600 focus:border-brand focus:outline-none'
              value={payload}
              onChange={(event) => setPayload(event.currentTarget.value)}
            />
          </div>
        </>
      )}

      {state === 'valid' && decoded && (
        <div className='flex flex-col items-center gap-4 text-center'>
          <FontAwesomeIcon
            icon={faCircleCheck}
            className='h-10 w-10 text-success-400'
          />
          <p className='text-lg font-semibold text-neutral-100'>
            Signature is valid
          </p>
          <div className='w-full text-left'>
            <p className='mb-1 text-xs text-neutral-500'>Signed by</p>
            <p className='break-all rounded-low border border-neutral-700 bg-neutral-950 p-3 text-xs text-neutral-300'>
              {decoded.address}
            </p>
          </div>
          <div className='w-full text-left'>
            <p className='mb-1 text-xs text-neutral-500'>Message</p>
            <p className='break-all rounded-low border border-neutral-700 bg-neutral-950 p-3 text-xs text-neutral-300'>
              {decoded.text}
            </p>
          </div>
        </div>
      )}

      {state === 'invalid' && (
        <div className='flex flex-col items-center gap-4 text-center'>
          <FontAwesomeIcon
            icon={faCircleXmark}
            className='h-10 w-10 text-danger-400'
          />
          <p className='text-lg font-semibold text-neutral-100'>
            Signature is invalid
          </p>
          <p className='text-sm text-neutral-500'>
            This signature does not match the message and address in the pasted
            payload.
          </p>
        </div>
      )}

      {state === 'error' && (
        <div className='flex flex-col items-center gap-4 text-center'>
          <FontAwesomeIcon
            icon={faCircleXmark}
            className='h-10 w-10 text-danger-400'
          />
          <p className='text-lg font-semibold text-neutral-100'>
            Could not verify
          </p>
          <p className='text-sm text-neutral-500'>{errorMessage}</p>
        </div>
      )}

      <div className='flex flex-col items-center gap-3'>
        {state === 'pending' && (
          <button
            type='button'
            onClick={handleVerify}
            disabled={!payload.trim()}
            className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
          >
            Verify
          </button>
        )}

        {state !== 'pending' && (
          <button
            type='button'
            onClick={handleClear}
            className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900'
          >
            Verify another signature
          </button>
        )}
      </div>
    </>
  );
};
