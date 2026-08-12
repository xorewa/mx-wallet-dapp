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

// Restyled in Canopy visual language and Dharitri-specific copy. Matches the
// real, already-validated conventions from Unlock's ProviderCards.tsx: icon
// swatches get a bg-canopy-bg3 fill (not a transparent/hollow outline), and
// every interactive element gets the same focus-visible ring treatment.
// Primary CTA uses canopy-forest (not the older Phase-10 `brand` green) to
// match the actual Canopy accent palette used everywhere else in this flow.
// The 4-step content itself (welcome / banking comparison / security
// disclaimers / confirmation) is kept as-is -- genuinely useful first-run
// education, not filler.
const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg2';
const primaryButton = `w-full rounded-low bg-canopy-forest py-2.5 text-sm font-semibold text-canopy-off transition-colors hover:bg-canopy-forestDim ${focusRing}`;

export const OnboardingModal = ({ onClose }: OnboardingModalProps) => {
  const [step, setStep] = useState(0);
  const totalSteps = 4;

  const finish = () => {
    localStorage.setItem(ONBOARDING_SEEN_KEY, 'true');
    onClose();
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/70'>
      <div className='flex h-[673px] w-full max-w-[730px] flex-col rounded-3xl bg-canopy-bg2 font-canopySans'>
        {/* Top 48px chrome row -- progress bar + back/close controls. */}
        <div className='flex h-12 shrink-0 items-center gap-4 px-8'>
          {step > 0 ? (
            <button
              type='button'
              onClick={() => setStep((s) => s - 1)}
              aria-label='Back'
              className={`shrink-0 rounded-full text-canopy-offDim hover:text-canopy-off ${focusRing}`}
            >
              <FontAwesomeIcon icon={faArrowLeft} className='h-4 w-4' />
            </button>
          ) : (
            <span className='w-4 shrink-0' />
          )}
          <div className='h-1 w-full overflow-hidden rounded-full bg-canopy-bg3'>
            <div
              className='h-full bg-canopy-forest transition-all'
              style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
            />
          </div>
          <button
            type='button'
            onClick={finish}
            aria-label='Close'
            className={`shrink-0 rounded-full text-canopy-offDim hover:text-canopy-off ${focusRing}`}
          >
            <FontAwesomeIcon icon={faXmark} className='h-4 w-4' />
          </button>
        </div>

        {/* Fixed 625px content area, content block anchored to the top and
            the action button(s) anchored to the bottom. */}
        <div className='flex h-[625px] flex-col items-center justify-between px-8 pb-8 text-center'>
          {step === 0 && (
            <>
              <div className='flex flex-col items-center gap-5 pt-8'>
                <h2 className='text-2xl font-medium text-canopy-off'>
                  Welcome to your Dharitri wallet!
                </h2>
                <span className='flex h-16 w-16 items-center justify-center rounded-full border-2 border-canopy-forest bg-canopy-bg3'>
                  <span className='text-xl font-semibold text-canopy-gold'>
                    D
                  </span>
                </span>
                <p className='max-w-[560px] text-sm text-canopy-offDim'>
                  This is the place where you can store your Dharitri tokens, so
                  it&apos;s of utmost importance that you guard it safely. Next,
                  we&apos;ll show you the best way to do so.
                </p>
              </div>
              <button
                type='button'
                onClick={() => setStep(1)}
                className={primaryButton}
              >
                Let&apos;s get started
              </button>
            </>
          )}

          {step === 1 && (
            <>
              <div className='flex flex-col items-center gap-5 pt-8'>
                <h2 className='text-2xl font-medium text-canopy-off'>
                  Differences between the Dharitri wallet and internet banking
                </h2>
                <p className='max-w-md text-sm text-canopy-offDim'>
                  Wallets &amp; accounts are everywhere on the web, here&apos;s
                  what&apos;s different about the Dharitri wallet:
                </p>
                <div className='grid w-full grid-cols-1 gap-3 sm:grid-cols-2'>
                  <div className='rounded-low border border-canopy-line bg-canopy-bg3 p-4 text-left'>
                    <p className='mb-3 text-sm font-semibold text-canopy-off'>
                      Internet banking:
                    </p>
                    <ul className='flex flex-col gap-2 text-sm text-canopy-offDim'>
                      <li>They control your account</li>
                      <li>They control your money</li>
                      <li>They add fees</li>
                      <li>They make the rules</li>
                    </ul>
                  </div>
                  <div className='rounded-low border border-canopy-forest bg-canopy-bg3 p-4 text-left'>
                    <p className='mb-3 text-sm font-semibold text-canopy-off'>
                      Dharitri wallet:
                    </p>
                    <ul className='flex flex-col gap-2 text-sm text-canopy-offDim'>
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
                className={primaryButton}
              >
                Continue
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <div className='flex flex-col items-center gap-5 pt-8'>
                <h2 className='text-2xl font-medium text-canopy-off'>
                  Your security is paramount to us
                </h2>
                <p className='max-w-md text-sm text-canopy-offDim'>
                  With this great power comes great responsibility, so it is
                  very important to understand that:
                </p>
                <div className='flex w-full flex-col gap-2'>
                  {securityPoints.map((point) => (
                    <div
                      key={point.text}
                      className='flex items-center gap-3 rounded-low border border-canopy-line bg-canopy-bg3 p-3 text-left'
                    >
                      <FontAwesomeIcon
                        icon={point.icon}
                        className='h-4 w-4 shrink-0 text-canopy-terracotta'
                      />
                      <span className='text-sm text-canopy-off'>
                        {point.text}
                      </span>
                    </div>
                  ))}
                </div>
                <p className='max-w-md text-xs text-canopy-offDim'>
                  Please be very careful to save your secret phrase and backup
                  your private keys. Your funds will depend on it.
                </p>
              </div>
              <button
                type='button'
                onClick={() => setStep(3)}
                className={primaryButton}
              >
                Continue
              </button>
            </>
          )}

          {step === 3 && (
            <>
              <div className='flex flex-col items-center gap-5 pt-8'>
                <h2 className='text-2xl font-medium text-canopy-off'>
                  You&apos;re awesome!
                </h2>
                <span className='flex h-16 w-16 items-center justify-center rounded-full border-2 border-canopy-forest bg-canopy-bg3'>
                  <FontAwesomeIcon
                    icon={faCheck}
                    className='h-6 w-6 text-canopy-forest'
                  />
                </span>
                <p className='max-w-[560px] text-sm text-canopy-offDim'>
                  Now you&apos;re ready to log in to your Dharitri wallet.
                </p>
              </div>
              <button type='button' onClick={finish} className={primaryButton}>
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
