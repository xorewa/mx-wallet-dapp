import { ChangeEvent, MouseEventHandler, useState } from 'react';
import { faCopy } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from 'components/Button';
import { DataTestIdsEnum } from 'localConstants';

interface CreateMnemonicsPropsType {
  onBack: MouseEventHandler;
  onNext: () => void;
  mnemonic: string;
}

export const CreateMnemonics = ({
  mnemonic,
  onBack,
  onNext
}: CreateMnemonicsPropsType) => {
  const mnemonicArray = mnemonic.split(' ');
  const [isValid, setIsValid] = useState(false);
  const [touched, setTouched] = useState(false);
  const [copied, setCopied] = useState(false);

  const goToCheckMnemonic = () => {
    if (touched && isValid) {
      return onNext();
    }

    setTouched(true);
    setIsValid(false);
  };

  const textToCopy = mnemonicArray
    .map((word, i) => `${i + 1} ${word}`)
    .join('\n');

  const handleCheckboxChange = (event: ChangeEvent<HTMLInputElement>) => {
    const checked = event.target.checked;

    setTouched(true);
    if (checked) {
      setIsValid(true);
    } else {
      setIsValid(false);
      event.target.setCustomValidity(
        'Please confirm you have written down and safely stored your secret phrase.'
      );
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className='flex min-h-full w-full flex-col items-center gap-4 pt-2 text-canopy-off'>
      <div className='w-full flex-1'>
        <div className='mb-6 flex w-full flex-col items-start gap-1'>
          <h3 className='text-lg font-medium text-canopy-off'>
            Write these 24 words down, in order
          </h3>
          <p
            className='text-sm text-canopy-offDim'
            data-testid={DataTestIdsEnum.mnemonicsDisclaimer}
          >
            This phrase is the only way back into your wallet. Nobody —
            including us — can recover it for you. Don&apos;t screenshot it.
          </p>
        </div>

        <div className='mb-6 w-full'>
          <div
            className='grid grid-cols-2 gap-2 rounded-low border border-canopy-line bg-canopy-bg p-4 sm:grid-cols-4'
            data-testid={DataTestIdsEnum.mnemonicWords}
          >
            {mnemonicArray.map((word, i) => (
              <div
                data-testid={DataTestIdsEnum.mnemonicWord}
                key={word + i}
                className='flex items-center gap-2 rounded-low border border-canopy-line bg-canopy-bg3 px-3 py-2.5'
              >
                <span className='font-canopyMono text-xs text-canopy-offDim'>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span
                  data-testid={`mnemonicWord${i}`}
                  className='text-sm text-canopy-off'
                >
                  {word}
                </span>
              </div>
            ))}
          </div>

          <div className='mt-3 flex justify-end'>
            <button
              type='button'
              onClick={handleCopy}
              className='flex items-center gap-2 rounded-low border border-canopy-lineStrong px-3 py-2 text-sm text-canopy-off transition-colors hover:bg-canopy-bg3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest'
            >
              <FontAwesomeIcon icon={faCopy} className='h-3.5 w-3.5' />
              {copied ? 'Copied' : 'Copy phrase'}
            </button>
          </div>
        </div>

        <label
          htmlFor='check'
          className='flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-low border border-canopy-line px-4 py-2.5 text-left transition-colors hover:border-canopy-forest'
        >
          <input
            type='checkbox'
            id='check'
            data-testid={DataTestIdsEnum.check}
            onChange={handleCheckboxChange}
            className='h-4 w-4 accent-canopy-forest'
          />

          <span
            data-testid={DataTestIdsEnum.mnemonicCheck}
            className='text-sm text-canopy-off'
          >
            I&apos;ve written the phrase down somewhere only I can reach.
          </span>
        </label>
      </div>

      <div className='flex w-full gap-3'>
        <Button
          className='flex-1 rounded-low border border-canopy-lineStrong py-2.5 text-sm font-semibold text-canopy-off hover:bg-canopy-bg3'
          onClick={onBack}
        >
          Back
        </Button>
        <Button
          className='flex-[2] rounded-low bg-canopy-forest py-2.5 text-sm font-semibold text-canopy-off hover:bg-canopy-forestDim disabled:cursor-not-allowed disabled:opacity-50'
          id='goToCheckMnemonic'
          data-testid={DataTestIdsEnum.goToCheckMnemonic}
          disabled={!isValid}
          onClick={goToCheckMnemonic}
        >
          Continue to the quiz
        </Button>
      </div>
    </div>
  );
};
