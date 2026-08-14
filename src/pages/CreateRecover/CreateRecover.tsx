import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useNavigate } from 'react-router-dom';
import { ProgressBar } from 'components/ProgressBar';
import { DataTestIdsEnum } from 'localConstants';
import {
  CreateDisclaimer,
  CreateMnemonics,
  CreateRecoverDownload,
  CreateRecoverPassword,
  CreateQuiz,
  RecoverMnemonics
} from './components';
import { useCreateRecoverState } from './hooks';

export const CreateRecover = () => {
  const navigate = useNavigate();
  const {
    createdAddress,
    keystoreString,
    currentStep,
    currentTitle,
    currentSection,
    totalSteps,
    isCreateRoute,
    mnemonic,
    steps,
    onBack,
    onNext,
    setCreatedAddress,
    setKeystoreString,
    setMnemonic
  } = useCreateRecoverState();
  const progressBarPercentageFill = Math.round((currentStep * 100) / steps);

  const stepComponents = [
    ...(isCreateRoute
      ? [
          <CreateDisclaimer onNext={onNext} setMnemonic={setMnemonic} />,
          <CreateMnemonics
            onBack={onBack}
            onNext={onNext}
            mnemonic={mnemonic}
          />,
          <CreateQuiz mnemonic={mnemonic} onBack={onBack} onNext={onNext} />
        ]
      : [<RecoverMnemonics onNext={onNext} setMnemonic={setMnemonic} />]),
    // Password is never step 0 on either route (index 3 on create, index 1
    // on recover), so Back is always valid here.
    <CreateRecoverPassword
      mnemonic={mnemonic}
      onBack={onBack}
      onNext={onNext}
      setCreatedAddress={setCreatedAddress}
      setKeystoreString={setKeystoreString}
    />,
    <CreateRecoverDownload
      createdAddress={createdAddress}
      keystoreString={keystoreString}
    />
  ];

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/70'>
      <div
        className='relative flex w-full max-w-[730px] flex-col rounded-3xl bg-canopy-bg2 p-8 font-canopySans'
        style={{ height: 'min(800px, 90vh)' }}
        data-testid={DataTestIdsEnum.createWalletPanel}
      >
        <button
          type='button'
          // Both /create and /recover are reachable from more than one
          // screen (Landing's own CTAs, Unlock's "Recover secret phrase"
          // and its "Create a Dharitri wallet" footer link) -- closing
          // used to always land on Landing regardless of entry point,
          // which is wrong when you arrived from Unlock. Going back in
          // history returns to wherever you actually came from.
          onClick={() => navigate(-1)}
          aria-label='Close'
          className='absolute right-6 top-6 text-canopy-offDim hover:text-canopy-off'
        >
          <FontAwesomeIcon icon={faXmark} className='h-4 w-4' />
        </button>

        <div className='mb-6 flex shrink-0 flex-col gap-3'>
          <div className='flex items-baseline gap-2 pr-8'>
            <h1
              className='text-xl font-semibold text-canopy-off'
              data-testid={DataTestIdsEnum.panelTitle}
            >
              {currentTitle}
            </h1>
            <span className='font-canopyMono text-[11px] uppercase tracking-[0.06em] text-canopy-offDim'>
              Step {currentStep + 1} of {totalSteps} · {currentSection}
            </span>
          </div>
          <ProgressBar progress={progressBarPercentageFill} />
        </div>

        {/* Fixed panel height (not size-to-content) so the shell doesn't
            visibly resize as steps swap in and out -- the word-grid step
            is far taller than e.g. the password step. Shorter steps center
            in the space; the word grid scrolls internally if it doesn't
            fit. */}
        <div className='flex flex-1 flex-col items-center justify-start overflow-y-auto'>
          {stepComponents[currentStep]}
        </div>
      </div>
    </div>
  );
};
