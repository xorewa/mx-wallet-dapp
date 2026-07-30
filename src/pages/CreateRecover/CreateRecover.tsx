import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useNavigate } from 'react-router-dom';
import { ProgressBar } from 'components/ProgressBar';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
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
          <CreateMnemonics onNext={onNext} mnemonic={mnemonic} />,
          <CreateQuiz mnemonic={mnemonic} onBack={onBack} onNext={onNext} />
        ]
      : [<RecoverMnemonics onNext={onNext} setMnemonic={setMnemonic} />]),
    <CreateRecoverPassword
      mnemonic={mnemonic}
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
        className='relative w-full max-w-[730px] overflow-y-auto rounded-3xl bg-neutral-950 p-8'
        style={{ maxHeight: '90vh' }}
        data-testid={DataTestIdsEnum.createWalletPanel}
      >
        <button
          type='button'
          onClick={() => navigate(RouteNamesEnum.home)}
          aria-label='Close'
          className='absolute right-6 top-6 text-neutral-500 hover:text-neutral-300'
        >
          <FontAwesomeIcon icon={faXmark} className='h-4 w-4' />
        </button>

        <div className='flex flex-col items-center justify-center gap-4 mb-6'>
          <ProgressBar progress={progressBarPercentageFill} />
          <h1
            className='text-xl font-semibold text-neutral-100 whitespace-nowrap'
            data-testid={DataTestIdsEnum.panelTitle}
          >
            {currentTitle}
          </h1>
        </div>

        <div className='flex flex-col items-center justify-center'>
          {stepComponents[currentStep]}
        </div>
      </div>
    </div>
  );
};
