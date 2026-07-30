import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useReplyToDapp, useReplyWithCancelled } from 'hooks';
import { Address, Message } from 'lib/sdkCore';
import { getAccountProvider, useGetAccount } from 'lib/sdkDapp';
import {
  WindowProviderResponseEnums,
  SignMessageStatusEnum
} from 'lib/sdkDappWebWalletCrossWindowProvider';
import { parseQueryParams } from 'lib/sdkJsWebWalletIo';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import { RouteNamesEnum } from 'localConstants/routes';
import { hookSelector } from 'redux/selectors';
import { resetHook } from 'redux/slices';
import { SignFailure, SignStepIndicator, SignSuccess } from './components';

export const SignMessage = () => {
  const { hookUrl } = useSelector(hookSelector);
  const dispatch = useDispatch();
  const replyToDapp = useReplyToDapp();
  const replyWithCancelled = useReplyWithCancelled({
    caller: 'SignMessage'
  });
  const [message, setMessage] = useState('');
  const [signedMessage, setSignedMessage] = useState<Message | null>(null);
  const [state, setState] = useState<'pending' | 'success' | 'error'>(
    'pending'
  );
  const [signature, setSignature] = useState('');
  const { address } = useGetAccount();
  const provider = getAccountProvider();
  const navigate = useNavigate();

  useEffect(() => {
    if (hookUrl) {
      const hookParams = parseQueryParams(hookUrl);
      setMessage(hookParams.message as string);
    }
  }, [hookUrl]);

  const handleSubmit = async () => {
    try {
      const messageToSign = new Message({
        address: new Address(address),
        data: new TextEncoder().encode(message)
      });

      const signedMessageResult = await provider.signMessage(messageToSign);

      if (!signedMessageResult?.signature) {
        if (message) {
          replyToDapp({
            type: WindowProviderResponseEnums.signMessageResponse,
            payload: {
              data: {
                status: SignMessageStatusEnum.failed
              }
            }
          });
          dispatch(resetHook());
        }

        setState('error');
        return;
      }

      const signatureHex = Buffer.from(signedMessageResult.signature).toString(
        'hex'
      );

      if (message && hookUrl) {
        replyToDapp({
          type: WindowProviderResponseEnums.signMessageResponse,
          payload: {
            data: {
              signature: signatureHex,
              status: SignMessageStatusEnum.signed
            }
          }
        });

        dispatch(resetHook());
      }

      setState('success');
      setSignature(signatureHex);
      setSignedMessage(signedMessageResult);
      setMessage('');
    } catch (error) {
      console.error(error);

      if (message && hookUrl) {
        replyToDapp({
          type: WindowProviderResponseEnums.signMessageResponse,
          payload: {
            data: {
              status: SignMessageStatusEnum.failed
            }
          }
        });
        dispatch(resetHook());
      }
      setState('error');
    }
  };

  const handleClear = () => {
    setSignature('');
    setState('pending');
  };

  const handleCancel = () => {
    dispatch(resetHook());
    navigate(RouteNamesEnum.dashboard);

    if (hookUrl) {
      replyWithCancelled();
    }
  };

  const step = state === 'pending' ? 1 : 2;

  return (
    <div className='mx-auto flex w-full max-w-lg flex-col gap-6 rounded-medium bg-neutral-900 p-8'>
      <SignStepIndicator step={step} />

      {state === 'pending' && (
        <>
          <div className='text-center'>
            <h1 className='text-xl font-semibold text-neutral-100'>
              Message Signing
            </h1>
            <p className='mt-1 text-sm text-neutral-500'>
              Type in the message that you would like to sign
            </p>
          </div>

          <div>
            <p className='mb-1 text-xs text-neutral-500'>Message to sign</p>
            <textarea
              placeholder='Write message here'
              className='h-32 w-full resize-none rounded-low border border-neutral-700 bg-neutral-950 p-3 text-sm text-neutral-200 placeholder-neutral-600 focus:border-brand focus:outline-none'
              value={message}
              onChange={(event) => {
                setMessage(event.currentTarget.value);
              }}
            />
          </div>
        </>
      )}

      {state === 'success' && signedMessage != null && (
        <SignSuccess
          message={signedMessage}
          signature={signature}
          address={address}
        />
      )}

      {state === 'error' && <SignFailure />}

      <div className='flex flex-col items-center gap-3'>
        {state === 'pending' && (
          <button
            type='button'
            data-testid={DataTestIdsEnum.signMessageBtn}
            onClick={handleSubmit}
            disabled={!message.trim()}
            className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
          >
            Sign
          </button>
        )}

        {state === 'success' && (
          <button
            type='button'
            onClick={handleClear}
            className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900'
          >
            Sign another message
          </button>
        )}

        {state === 'error' && (
          <button
            type='button'
            onClick={handleClear}
            className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900'
          >
            Try again
          </button>
        )}

        <button
          type='button'
          data-testid={DataTestIdsEnum.cancelSignMessageBtn}
          onClick={handleCancel}
          className='text-sm text-brand hover:underline'
        >
          Close
        </button>
      </div>
    </div>
  );
};
