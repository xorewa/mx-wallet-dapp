import { useEffect, useState } from 'react';
import {
  faCircleCheck,
  faCircleXmark,
  faCopy
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import {
  FeaturePageLayout,
  featurePageLayoutActionRowClassName,
  featurePageLayoutCancelClassName,
  featurePageLayoutCommitClassName
} from 'components/Layout/FeaturePageLayout';
import {
  useCloseToolModal,
  useReplyToDapp,
  useReplyWithCancelled
} from 'hooks';
import { Address, Message } from 'lib/sdkCore';
import { getAccountProvider, useGetAccount } from 'lib/sdkDapp';
import {
  WindowProviderResponseEnums,
  SignMessageStatusEnum
} from 'lib/sdkDappWebWalletCrossWindowProvider';
import { parseQueryParams } from 'lib/sdkJsWebWalletIo';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import { hookSelector } from 'redux/selectors';
import { resetHook } from 'redux/slices';
import { VerifySignature } from './components';
import { buildSignaturePayload } from './helpers';
import {
  fieldLabelClassName,
  statusBannerErrorClassName,
  statusBannerSuccessClassName,
  textareaClassName
} from './styles';

// Section K: this and VerifySignature previously reached each other through
// a "...or verify a signature" text link that silently swapped out the
// 2-step rail underneath -- two real jobs behind one hidden mode switch.
// Sign/Verify are now always-visible tabs on one shared "Messages" shell
// (title fixed regardless of tab, was mode-dependent before), and the step
// rail (SignStepIndicator) is gone entirely: a result is a status banner,
// not a second numbered step.
export const SignMessage = () => {
  const { hookUrl } = useSelector(hookSelector);
  const dispatch = useDispatch();
  const replyToDapp = useReplyToDapp();
  const replyWithCancelled = useReplyWithCancelled({
    caller: 'SignMessage'
  });
  const [tab, setTab] = useState<'sign' | 'verify'>('sign');
  const [message, setMessage] = useState('');
  const [signedMessage, setSignedMessage] = useState<Message | null>(null);
  const [state, setState] = useState<'pending' | 'success' | 'error'>(
    'pending'
  );
  const [signature, setSignature] = useState('');
  const [signErrorMessage, setSignErrorMessage] = useState<string>();
  const [copied, setCopied] = useState(false);
  const { address } = useGetAccount();
  const provider = getAccountProvider();
  const closeToolModal = useCloseToolModal();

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

        setSignErrorMessage(
          'The connected provider did not return a signature.'
        );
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
      setSignErrorMessage(
        error instanceof Error ? error.message : 'The signing request failed.'
      );
      setState('error');
    }
  };

  const handleClear = () => {
    setSignature('');
    setSignErrorMessage(undefined);
    setState('pending');
  };

  const handleCancel = () => {
    dispatch(resetHook());
    closeToolModal();

    if (hookUrl) {
      replyWithCancelled();
    }
  };

  const signaturePayload =
    state === 'success' && signedMessage
      ? buildSignaturePayload({
          data: signedMessage.data,
          signature,
          address,
          version: signedMessage.version,
          signer: signedMessage.signer
        })
      : '';

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(signaturePayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Payload is already shown in a selectable well below.
    }
  };

  return (
    <FeaturePageLayout title='Messages'>
      <div className='-mx-5 -mt-5 mb-[18px] flex gap-0.5 border-b border-canopy-line px-5'>
        <button
          type='button'
          onClick={() => setTab('sign')}
          className={classNames(
            'mr-5 border-0 border-b-2 bg-transparent px-1 py-3 text-sm',
            tab === 'sign'
              ? 'border-brand font-medium text-canopy-off'
              : 'border-transparent font-normal text-canopy-offDim'
          )}
        >
          Sign
        </button>
        <button
          type='button'
          onClick={() => setTab('verify')}
          className={classNames(
            'border-0 border-b-2 bg-transparent px-1 py-3 text-sm',
            tab === 'verify'
              ? 'border-brand font-medium text-canopy-off'
              : 'border-transparent font-normal text-canopy-offDim'
          )}
        >
          Verify
        </button>
      </div>

      {tab === 'verify' ? (
        <VerifySignature onCancel={handleCancel} />
      ) : (
        <>
          {state === 'pending' && (
            <div className='flex flex-col gap-[18px]'>
              <p className='text-[13.5px] leading-[1.6] text-canopy-offDim'>
                Signing proves you control this address. It costs nothing and
                never moves funds.
              </p>
              <div>
                <label className={fieldLabelClassName}>Message</label>
                <textarea
                  placeholder='Type the message you want to sign'
                  className={textareaClassName}
                  value={message}
                  onChange={(event) => {
                    setMessage(event.currentTarget.value);
                  }}
                />
              </div>
              <div className={featurePageLayoutActionRowClassName}>
                <button
                  type='button'
                  data-testid={DataTestIdsEnum.cancelSignMessageBtn}
                  onClick={handleCancel}
                  className={featurePageLayoutCancelClassName}
                >
                  Close
                </button>
                <button
                  type='button'
                  data-testid={DataTestIdsEnum.signMessageBtn}
                  onClick={handleSubmit}
                  disabled={!message.trim()}
                  className={featurePageLayoutCommitClassName}
                >
                  Sign message
                </button>
              </div>
            </div>
          )}

          {state === 'success' && signedMessage != null && (
            <div className='flex flex-col gap-[18px]'>
              <div className={statusBannerSuccessClassName}>
                <FontAwesomeIcon
                  icon={faCircleCheck}
                  className='h-3.5 w-3.5 text-success-400'
                />
                <span className='text-sm font-medium text-canopy-off'>
                  Signed
                </span>
              </div>
              <div>
                <label className={fieldLabelClassName}>Message</label>
                <div className='rounded-[8px] border border-canopy-line bg-canopy-bg3 px-3.5 py-[11px] text-sm text-canopy-off'>
                  {Buffer.from(signedMessage.data).toString()}
                </div>
              </div>
              <div>
                <label className={fieldLabelClassName}>Signature payload</label>
                <div
                  data-testid='signaturePayload'
                  className='max-h-24 overflow-y-auto break-all rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px] font-canopyMono text-xs leading-[1.6] text-canopy-offDim'
                >
                  {signaturePayload}
                </div>
              </div>
              <div className={featurePageLayoutActionRowClassName}>
                <button
                  type='button'
                  onClick={handleClear}
                  className={featurePageLayoutCancelClassName}
                >
                  Sign another
                </button>
                <button
                  type='button'
                  onClick={handleCopyPayload}
                  className={classNames(
                    featurePageLayoutCommitClassName,
                    'flex items-center justify-center gap-2'
                  )}
                >
                  <FontAwesomeIcon icon={faCopy} className='h-3 w-3' />
                  {copied ? 'Copied!' : 'Copy payload'}
                </button>
              </div>
            </div>
          )}

          {state === 'error' && (
            <div className='flex flex-col gap-[18px]'>
              <div className={statusBannerErrorClassName}>
                <FontAwesomeIcon
                  icon={faCircleXmark}
                  className='h-3.5 w-3.5 shrink-0 text-danger-400'
                />
                <div>
                  <div className='text-sm font-medium text-canopy-off'>
                    Message could not be signed
                  </div>
                  <div className='mt-0.5 text-[13px] text-canopy-offDim'>
                    {signErrorMessage ?? 'The signing request failed.'}
                  </div>
                </div>
              </div>
              <div className={featurePageLayoutActionRowClassName}>
                <button
                  type='button'
                  onClick={handleCancel}
                  className={featurePageLayoutCancelClassName}
                >
                  Close
                </button>
                <button
                  type='button'
                  onClick={handleClear}
                  className={featurePageLayoutCommitClassName}
                >
                  Try again
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </FeaturePageLayout>
  );
};
