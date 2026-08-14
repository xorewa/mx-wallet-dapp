import { useState } from 'react';
import {
  faBorderAll,
  faCamera,
  faCoins,
  faHandHoldingDollar,
  faLock,
  faPen,
  faRightLeft
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

const ONBOARDING_SEEN_KEY = 'onboardingSeen';
const TOTAL_STEPS = 4;

// Content re-purposed per Section M of the design handoff: security is
// promoted to step 1 (the only thing a user must understand before
// generating a phrase), step 2 replaces the old bank-vs-wallet table with
// what the wallet actually does, step 3 is new -- it primes the phrase
// screen, which previously arrived cold -- and step 4 is the create-or-
// connect choice the flow already existed to reach. Retired: the old
// "Welcome to your Dharitri wallet!" step and the closing "You're awesome!",
// which only confirmed you had finished reading.
const keysPoints = [
  {
    icon: faHandHoldingDollar,
    text: 'We cannot access your funds — and neither can anyone who compromises us'
  },
  {
    icon: faLock,
    text: 'We cannot recover your secret phrase or reset your password'
  },
  {
    icon: faRightLeft,
    text: 'Transactions cannot be reversed, cancelled or refunded'
  }
];

const whatItsForPoints = [
  { icon: faCoins, text: 'Hold and send tokens and NFTs' },
  { icon: faLock, text: 'Stake to earn and secure the network' },
  { icon: faBorderAll, text: 'Connect to apps in Explore' }
];

const phraseBackupPoints = [
  { icon: faPen, text: 'Write them on paper, in order' },
  { icon: faCamera, text: 'Never screenshot or type them into a website' }
];

interface OnboardingModalProps {
  onClose: () => void;
  onCreateWallet: () => void;
  onHaveWallet: () => void;
}

// Restyled in Canopy visual language and Dharitri-specific copy. Matches the
// real, already-validated conventions from Unlock's ProviderCards.tsx: icon
// swatches get a bg-canopy-bg3 fill (not a transparent/hollow outline), and
// every interactive element gets the same focus-visible ring treatment.
// Primary CTA uses canopy-forest (not the older Phase-10 `brand` green) --
// this component's own history: an earlier draft of the design handoff said
// to move it to bg-brand, then retracted that after finding the comment
// below already defended this choice. Pre-auth Canopy (Unlock, onboarding)
// and the authenticated app never share a screen, so two primaries is
// coherent -- the rule is one primary per scope, not one globally.
const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg2';
const primaryButton = `flex-1 rounded-low bg-canopy-forest py-2.5 text-sm font-semibold text-canopy-off transition-colors hover:bg-canopy-forestDim ${focusRing}`;
const outlinedButton = `flex-1 rounded-low border border-canopy-lineStrong py-2.5 text-sm font-semibold text-canopy-off transition-colors hover:bg-canopy-bg3 ${focusRing}`;

export const OnboardingModal = ({
  onClose,
  onCreateWallet,
  onHaveWallet
}: OnboardingModalProps) => {
  const [step, setStep] = useState(0);

  // Skip is the sole, explicit, labelled way to leave onboarding early --
  // it deliberately marks onboardingSeen (bug #6's fix): a mis-click here is
  // no longer possible the way a bare ✕ icon invited, since this reads as a
  // decision rather than a decoration.
  const skip = () => {
    localStorage.setItem(ONBOARDING_SEEN_KEY, 'true');
    onClose();
  };

  const finishInto = (next: () => void) => {
    localStorage.setItem(ONBOARDING_SEEN_KEY, 'true');
    next();
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/70'>
      {/* Fixed shell size (not size-to-content) so the card doesn't visibly
          resize as steps swap in and out -- step 1 (3 points + 1 button) and
          step 4 (paragraph + 3 buttons) are very different heights. The old
          h-[673px] version had the opposite problem (a single fixed height
          for content that used to be far shorter, leaving ~300px of dead
          space on step 1) -- this is the same fixed-shell fix already
          applied to the Create/Recover modal, sized to this content instead. */}
      <div
        className='flex w-full max-w-[730px] flex-col rounded-3xl bg-canopy-bg2 font-canopySans'
        style={{ height: 'min(560px, 90vh)' }}
      >
        <div className='flex shrink-0 items-center justify-between gap-4 px-8 pt-6'>
          <div className='flex items-baseline gap-2'>
            <h2 className='text-base font-medium text-canopy-off'>
              Before you start
            </h2>
            <span className='font-canopyMono text-[11px] text-canopy-offDim'>
              {step + 1} OF {TOTAL_STEPS}
            </span>
          </div>
          <button
            type='button'
            onClick={skip}
            className={`shrink-0 text-sm text-canopy-offDim hover:text-canopy-off ${focusRing}`}
          >
            Skip
          </button>
        </div>

        <div className='mx-8 mt-4 h-1 shrink-0 overflow-hidden rounded-full bg-canopy-bg3'>
          <div
            className='h-full bg-canopy-forest transition-all'
            style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
          />
        </div>

        <div className='flex flex-1 flex-col gap-5 overflow-y-auto px-8 py-8 text-left'>
          {step === 0 && (
            <>
              <div>
                <h3 className='text-xl font-medium text-canopy-off'>
                  You hold the keys — nobody else
                </h3>
                <p className='mt-2 text-sm text-canopy-offDim'>
                  This wallet isn&apos;t an account with a provider.
                  There&apos;s no password reset and no support line that can
                  move your funds. That&apos;s the point, and it changes three
                  things:
                </p>
              </div>
              <div className='flex flex-col gap-2'>
                {keysPoints.map((point) => (
                  <div
                    key={point.text}
                    className='flex items-center gap-3 rounded-low border border-canopy-line bg-canopy-bg3 p-3.5'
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
            </>
          )}

          {step === 1 && (
            <>
              <div>
                <h3 className='text-xl font-medium text-canopy-off'>
                  What this wallet is for
                </h3>
                <p className='mt-2 text-sm text-canopy-offDim'>
                  Hold and move assets on Dharitri L1, stake to help secure the
                  network, and connect to apps built on it. It is the
                  general-purpose wallet for the chain.
                </p>
              </div>
              <div className='flex flex-col gap-2'>
                {whatItsForPoints.map((point) => (
                  <div
                    key={point.text}
                    className='flex items-center gap-3 rounded-low border border-canopy-line bg-canopy-bg3 p-3.5'
                  >
                    <FontAwesomeIcon
                      icon={point.icon}
                      className='h-4 w-4 shrink-0 text-canopy-offDim'
                    />
                    <span className='text-sm text-canopy-off'>
                      {point.text}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <h3 className='text-xl font-medium text-canopy-off'>
                  Your phrase is the only backup
                </h3>
                <p className='mt-2 text-sm text-canopy-offDim'>
                  The next screen shows 24 words. Written down and stored
                  offline, they restore this wallet anywhere. Stored in a
                  screenshot or a note app, they are the fastest way to lose it.
                </p>
              </div>
              <div className='flex flex-col gap-2'>
                {phraseBackupPoints.map((point) => (
                  <div
                    key={point.text}
                    className='flex items-center gap-3 rounded-low border border-canopy-line bg-canopy-bg3 p-3.5'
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
            </>
          )}

          {step === 3 && (
            <div>
              <h3 className='text-xl font-medium text-canopy-off'>
                Ready when you are
              </h3>
              <p className='mt-2 text-sm text-canopy-offDim'>
                Create a new wallet and you will generate that phrase now. If
                you already have one, connect instead — keystore, PEM, Ledger or
                your recovery phrase.
              </p>
            </div>
          )}
        </div>

        {/* Fixed footer, outside the scrollable content -- so Back/
            Continue land in the same position on every step instead of
            drifting with how much text/points precede them. */}
        <div className='flex shrink-0 gap-3 px-8 pb-8'>
          {step === 0 && (
            <div className='flex w-full justify-end'>
              <button
                type='button'
                onClick={() => setStep(1)}
                className={`${primaryButton} flex-none px-8`}
              >
                Got it
              </button>
            </div>
          )}

          {step === 1 && (
            <>
              <button
                type='button'
                onClick={() => setStep(0)}
                className={outlinedButton}
              >
                Back
              </button>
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
              <button
                type='button'
                onClick={() => setStep(1)}
                className={outlinedButton}
              >
                Back
              </button>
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
              <button
                type='button'
                onClick={() => setStep(2)}
                className={outlinedButton}
              >
                Back
              </button>
              <button
                type='button'
                onClick={() => finishInto(onHaveWallet)}
                className={outlinedButton}
              >
                I already have one
              </button>
              <button
                type='button'
                onClick={() => finishInto(onCreateWallet)}
                className={primaryButton}
              >
                Create a wallet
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
