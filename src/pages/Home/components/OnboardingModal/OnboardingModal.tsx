import { useState } from 'react';
import {
  faArrowLeft,
  faCheck,
  faHandHoldingDollar,
  faLock,
  faRightLeft,
  faXmark
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MultiversXLogo from 'assets/img/multiversx-logo.svg?react';

const ONBOARDING_SEEN_KEY = 'onboardingSeen';

const securityPoints = [
  { icon: faHandHoldingDollar, text: 'We can’t access your funds' },
  { icon: faLock, text: 'We can’t recover or reset your passwords' },
  {
    icon: faRightLeft,
    text: 'We can’t reverse, cancel or refund transactions'
  }
];

interface OnboardingModalProps {
  onClose: () => void;
}

export const OnboardingModal = ({ onClose }: OnboardingModalProps) => {
  const [step, setStep] = useState(0);
  const totalSteps = 4;

  const finish = () => {
    localStorage.setItem(ONBOARDING_SEEN_KEY, 'true');
    onClose();
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/70'>
      <div className='flex h-[673px] w-full max-w-[730px] flex-col rounded-3xl bg-neutral-950'>
        {/* Top 48px chrome row -- progress bar + back/close controls. Fixed
            height, matching the live reference's `.modal-content` (730x673)
            = this 48px row + `.modal-layout-content` (730x625) below,
            measured directly against wallet.multiversx.com. */}
        <div className='flex h-12 shrink-0 items-center gap-4 px-8'>
          {step > 0 ? (
            <button
              type='button'
              onClick={() => setStep((s) => s - 1)}
              aria-label='Back'
              className='shrink-0 text-neutral-500 hover:text-neutral-300'
            >
              <FontAwesomeIcon icon={faArrowLeft} className='h-4 w-4' />
            </button>
          ) : (
            <span className='w-4 shrink-0' />
          )}
          <div className='h-1 w-full overflow-hidden rounded-full bg-neutral-800'>
            <div
              className='h-full bg-brand transition-all'
              style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
            />
          </div>
          <button
            type='button'
            onClick={finish}
            aria-label='Close'
            className='shrink-0 text-neutral-500 hover:text-neutral-300'
          >
            <FontAwesomeIcon icon={faXmark} className='h-4 w-4' />
          </button>
        </div>

        {/* Fixed 625px content area, content block anchored to the top and
            the action button(s) anchored to the bottom -- matches the
            reference's consistent modal height across steps of very
            different content length, rather than shrinking to fit. */}
        <div className='flex h-[625px] flex-col items-center justify-between px-8 pb-8 text-center'>
          {step === 0 && (
            <>
              <div className='flex flex-col items-center gap-5 pt-8'>
                <h2 className='text-2xl font-medium text-neutral-100'>
                  Welcome to the MultiversX wallet!
                </h2>
                <span className='flex h-16 w-16 items-center justify-center rounded-full border-2 border-brand'>
                  <MultiversXLogo className='h-7' />
                </span>
                <p className='max-w-[560px] text-sm text-neutral-400'>
                  This is the place where you can store your MultiversX tokens,
                  so it&apos;s of utmost importance that you guard it safely.
                  Next, we&apos;ll show you the best way to do so.
                </p>
              </div>
              <button
                type='button'
                onClick={() => setStep(1)}
                className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900'
              >
                Let&apos;s get started
              </button>
            </>
          )}

          {step === 1 && (
            <>
              <div className='flex flex-col items-center gap-5 pt-8'>
                <h2 className='text-2xl font-medium text-neutral-100'>
                  Differences between the MultiversX wallet and internet banking
                </h2>
                <p className='max-w-md text-sm text-neutral-400'>
                  Wallets &amp; accounts are everywhere on the web, here&apos;s
                  what&apos;s different about the MultiversX wallet:
                </p>
                <div className='grid w-full grid-cols-1 gap-3 sm:grid-cols-2'>
                  <div className='rounded-low border border-neutral-800 p-4 text-left'>
                    <p className='mb-3 text-sm font-semibold text-neutral-200'>
                      Internet banking:
                    </p>
                    <ul className='flex flex-col gap-2 text-sm text-neutral-500'>
                      <li>They control your account</li>
                      <li>They control your money</li>
                      <li>They add fees</li>
                      <li>They make the rules</li>
                    </ul>
                  </div>
                  <div className='rounded-low border border-brand p-4 text-left'>
                    <p className='mb-3 text-sm font-semibold text-neutral-200'>
                      MultiversX wallet:
                    </p>
                    <ul className='flex flex-col gap-2 text-sm text-neutral-500'>
                      <li>You own your account</li>
                      <li>You control your money</li>
                      <li>You pay 100x lower fees</li>
                      <li>You do what you want</li>
                    </ul>
                  </div>
                </div>
              </div>
              <button
                type='button'
                onClick={() => setStep(2)}
                className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900'
              >
                Continue
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <div className='flex flex-col items-center gap-5 pt-8'>
                <h2 className='text-2xl font-medium text-neutral-100'>
                  Your security is paramount to us
                </h2>
                <p className='max-w-md text-sm text-neutral-400'>
                  With this great power comes great responsibility, so it is
                  very important to understand that:
                </p>
                <div className='flex w-full flex-col gap-2'>
                  {securityPoints.map((point) => (
                    <div
                      key={point.text}
                      className='flex items-center gap-3 rounded-low border border-neutral-800 p-3 text-left'
                    >
                      <FontAwesomeIcon
                        icon={point.icon}
                        className='h-4 w-4 shrink-0 text-danger-400'
                      />
                      <span className='text-sm text-neutral-300'>
                        {point.text}
                      </span>
                    </div>
                  ))}
                </div>
                <p className='max-w-md text-xs text-neutral-500'>
                  Please be very careful to save your secret phrase and backup
                  your private keys. Your funds will depend on it.
                </p>
              </div>
              <button
                type='button'
                onClick={() => setStep(3)}
                className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900'
              >
                Continue
              </button>
            </>
          )}

          {step === 3 && (
            <>
              <div className='flex flex-col items-center gap-5 pt-8'>
                <h2 className='text-2xl font-medium text-neutral-100'>
                  You&apos;re awesome!
                </h2>
                <span className='flex h-16 w-16 items-center justify-center rounded-full border-2 border-brand'>
                  <FontAwesomeIcon
                    icon={faCheck}
                    className='h-6 w-6 text-brand'
                  />
                </span>
                <p className='max-w-[560px] text-sm text-neutral-400'>
                  Now you&apos;re ready to login to the MultiversX wallet.
                </p>
              </div>
              <button
                type='button'
                onClick={finish}
                className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900'
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const hasSeenOnboarding = () =>
  localStorage.getItem(ONBOARDING_SEEN_KEY) === 'true';
