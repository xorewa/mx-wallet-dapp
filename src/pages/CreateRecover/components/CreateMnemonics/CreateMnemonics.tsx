import { ChangeEvent, useState } from 'react';
import { faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from 'components/Button';
import { CopyButton } from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';

interface CreateMnemonicsPropsType {
  onNext: () => void;
  mnemonic: string;
}

export const CreateMnemonics = ({
  mnemonic,
  onNext
}: CreateMnemonicsPropsType) => {
  const mnemonicArray = mnemonic.split(' ');
  const [isValid, setIsValid] = useState(false);
  const [touched, setTouched] = useState(false);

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

  return (
    <div className='flex flex-col items-center gap-4 pt-2 text-neutral-300'>
      <div className='flex w-full flex-col items-center gap-4 mb-6'>
        <div>
          <p
            className='text-sm text-neutral-400'
            data-testid={DataTestIdsEnum.mnemonicsDisclaimer}
          >
            <FontAwesomeIcon icon={faInfoCircle} className='text-brand' /> Write
            down these words in this exact order. You can use them to access
            your wallet, make sure you protect them.
          </p>
        </div>

        <div
          className='relative flex w-full flex-row flex-wrap items-center justify-start gap-2 rounded-low border border-neutral-800 bg-neutral-900 p-4'
          data-testid={DataTestIdsEnum.mnemonicWords}
        >
          {mnemonicArray.map((word, i) => (
            <div
              data-testid={DataTestIdsEnum.mnemonicWord}
              key={word + i}
              className='flex flex-row items-center justify-center gap-1 rounded border border-neutral-700 bg-neutral-800 p-2 text-sm text-neutral-200'
            >
              <span>{i + 1}</span>
              <span data-testid={`mnemonicWord${i}`}>{word}</span>
            </div>
          ))}

          <CopyButton
            className='absolute right-0 bottom-0 m-2 text-neutral-500'
            text={textToCopy}
          />
        </div>

        <div className='flex items-start gap-2 self-start text-left'>
          <input
            type='checkbox'
            id='check'
            data-testid={DataTestIdsEnum.check}
            onChange={handleCheckboxChange}
            className='mt-1'
          />

          <label
            htmlFor='check'
            data-testid={DataTestIdsEnum.mnemonicCheck}
            className='text-sm text-neutral-300'
          >
            I confirm I have written down and safely stored my secret phrase.
          </label>
        </div>
      </div>

      <Button
        className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
        id='goToCheckMnemonic'
        data-testid={DataTestIdsEnum.goToCheckMnemonic}
        disabled={!isValid}
        onClick={goToCheckMnemonic}
      >
        Create Wallet
      </Button>
    </div>
  );
};
