import { faCircleCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Message } from 'lib/sdkCore';
import { CopyButton } from 'lib/sdkDapp';
import { decodeMessage } from '../helpers';

interface VerifyMessagePropsType {
  message: Message;
  signature: string;
  address: string;
}

export const SignSuccess = (props: VerifyMessagePropsType) => {
  if (props.message == null) {
    return null;
  }

  const { encodedMessage } = decodeMessage({
    message: props.message,
    signature: props.signature
  });

  const signaturePayload = JSON.stringify({
    message: encodedMessage,
    signature: `0x${props.signature}`
  });

  return (
    <div className='flex flex-col items-center gap-4 text-center'>
      <FontAwesomeIcon icon={faCircleCheck} className='h-10 w-10 text-brand' />
      <p className='text-lg font-semibold text-neutral-100'>Message signed!</p>
      <p className='text-sm text-neutral-500'>
        You can check out your signature below.
      </p>

      <div className='w-full text-left'>
        <p className='mb-1 text-xs text-neutral-500'>Signature</p>
        <div className='flex items-start gap-2 rounded-low border border-neutral-700 bg-neutral-950 p-3'>
          <p className='flex-1 break-all text-xs text-neutral-300'>
            {signaturePayload}
          </p>
          <CopyButton
            text={signaturePayload}
            className='shrink-0 text-neutral-500 hover:text-neutral-200'
          />
        </div>
      </div>
    </div>
  );
};
