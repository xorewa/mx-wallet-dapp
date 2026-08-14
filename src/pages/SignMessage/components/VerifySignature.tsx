import { useState } from 'react';
import {
  faCircleCheck,
  faCircleXmark
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import {
  featurePageLayoutActionRowClassName,
  featurePageLayoutCancelClassName,
  featurePageLayoutCommitClassName
} from 'components/Layout/FeaturePageLayout';
import { verifySignaturePayload } from '../helpers';
import {
  fieldLabelClassName,
  statusBannerErrorClassName,
  statusBannerSuccessClassName,
  textareaClassName
} from '../styles';

interface VerifySignaturePropsType {
  onCancel: () => void;
}

type VerifyState = 'pending' | 'valid' | 'invalid' | 'error';

export const VerifySignature = ({ onCancel }: VerifySignaturePropsType) => {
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

  const hasError = state === 'invalid' || state === 'error';

  return (
    <div className='flex flex-col gap-[18px]'>
      {state === 'valid' && (
        <div className={statusBannerSuccessClassName}>
          <FontAwesomeIcon
            icon={faCircleCheck}
            className='h-3.5 w-3.5 text-success-400'
          />
          <span className='text-sm font-medium text-canopy-off'>
            Signature is valid
          </span>
        </div>
      )}

      {/* Section K: real, distinct copy per real code path (verified
          against signaturePayload.ts's own VerifySignatureResult union) --
          'invalid' means the payload parsed fine but the signature wasn't
          produced by the address inside it; 'error' means the payload
          itself couldn't be read. Not the same failure, so not the same
          message. */}
      {state === 'invalid' && (
        <div className={statusBannerErrorClassName}>
          <FontAwesomeIcon
            icon={faCircleXmark}
            className='h-3.5 w-3.5 shrink-0 text-danger-400'
          />
          <div>
            <div className='text-sm font-medium text-canopy-off'>
              Signature doesn&apos;t match
            </div>
            <div className='mt-0.5 text-[13px] text-canopy-offDim'>
              The payload is valid JSON, but the signature wasn&apos;t produced
              by the address inside it.
            </div>
          </div>
        </div>
      )}

      {state === 'error' && (
        <div className={statusBannerErrorClassName}>
          <FontAwesomeIcon
            icon={faCircleXmark}
            className='h-3.5 w-3.5 shrink-0 text-danger-400'
          />
          <div>
            <div className='text-sm font-medium text-canopy-off'>
              Could not verify
            </div>
            <div className='mt-0.5 text-[13px] text-canopy-offDim'>
              {errorMessage}
            </div>
          </div>
        </div>
      )}

      {state === 'valid' && decoded ? (
        <>
          <div>
            <label className={fieldLabelClassName}>Signed by</label>
            <div className='break-all rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px] font-canopyMono text-xs text-canopy-off'>
              {decoded.address}
            </div>
          </div>
          <div>
            <label className={fieldLabelClassName}>Message</label>
            <div className='rounded-[8px] border border-canopy-line bg-canopy-bg3 px-3.5 py-[11px] text-sm text-canopy-off'>
              {decoded.text}
            </div>
          </div>
        </>
      ) : (
        <div>
          <label className={fieldLabelClassName}>Payload to verify</label>
          <textarea
            placeholder='Paste the signature payload here'
            className={classNames(
              textareaClassName,
              'font-canopyMono text-xs leading-[1.6]',
              hasError && 'border-danger-600'
            )}
            value={payload}
            onChange={(event) => setPayload(event.currentTarget.value)}
          />
        </div>
      )}

      <div className={featurePageLayoutActionRowClassName}>
        <button
          type='button'
          onClick={onCancel}
          className={featurePageLayoutCancelClassName}
        >
          Close
        </button>
        {state === 'pending' && (
          <button
            type='button'
            onClick={handleVerify}
            disabled={!payload.trim()}
            className={featurePageLayoutCommitClassName}
          >
            Verify
          </button>
        )}
        {hasError && (
          <button
            type='button'
            onClick={handleClear}
            className={featurePageLayoutCommitClassName}
          >
            Verify again
          </button>
        )}
        {state === 'valid' && (
          <button
            type='button'
            onClick={handleClear}
            className={featurePageLayoutCommitClassName}
          >
            Verify another
          </button>
        )}
      </div>
    </div>
  );
};
