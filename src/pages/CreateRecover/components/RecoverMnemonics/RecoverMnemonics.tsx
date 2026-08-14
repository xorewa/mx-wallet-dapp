import { faClose, faPaste } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { DraggableArea } from 'react-draggable-tags';
import Select from 'react-select';
import { Button } from 'components/Button';
import { MxLink } from 'components/MxLink';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { RecoverMnemonicsPropsType, useRecoverMnemonics } from './hooks';
import { isChromeIOS, mnemonicWords as allMnemonicWords } from '../../helpers';
import { SelectOptionType } from '../../types';

export const RecoverMnemonics = ({
  onNext,
  setMnemonic
}: RecoverMnemonicsPropsType) => {
  const {
    handlePasteWords,
    onSubmit,
    handleRemoveTag,
    handleAddTag,
    error,
    inputValue,
    words,
    reorderWords
  } = useRecoverMnemonics({ onNext, setMnemonic });

  const mnemonicWordsOptions: SelectOptionType[] = allMnemonicWords.map(
    (word) => ({
      label: word,
      value: word
    })
  );

  const goToUnlockSection = (
    <MxLink
      className='text-sm text-canopy-gold hover:underline'
      to={RouteNamesEnum.unlock}
    >
      Back to unlock
    </MxLink>
  );

  return (
    <div className='flex min-h-full w-full flex-col items-center justify-start gap-4 text-canopy-off'>
      <div className='w-full flex-1'>
        <div className='mb-2 flex w-full flex-col items-center gap-1 text-center'>
          <h3 className='text-lg font-medium text-canopy-off'>
            Recover your secret phrase
          </h3>
          <p className='text-sm text-canopy-offDim'>
            Type in the words of your secret phrase in the right order, press
            Enter after each one.
          </p>
        </div>

        <div className='w-full'>
          {isChromeIOS() && (
            <div className='p-2 border border-warning-700 rounded bg-warning-300 mb-spacer my-3'>
              <p className='m-0 text-neutral-900'>
                Due to a{' '}
                <a
                  href='https://groups.google.com/a/chromium.org/g/chromium-html5/c/RKQ0ZJIj7c4?pli=1'
                  rel='noopener noreferrer nofollow'
                  target='_blank'
                >
                  Chrome bug
                </a>{' '}
                there are issues with recovering a wallet using Chrome on iOS.
                Please use Safari to recover the wallet and then you can
                continue using it in Chrome.
              </p>
            </div>
          )}

          <div className='w-full flex flex-col items-center gap-4'>
            <div className='w-full'>
              <label className='block text-sm font-medium mb-2 text-canopy-off'>
                Secret Phrase
              </label>

              <div
                className={classNames(
                  'relative h-full rounded-low border border-canopy-line bg-canopy-bg p-4',
                  { 'border-danger-600': error, 'p-8': words.length === 0 }
                )}
              >
                <DraggableArea
                  tags={words}
                  render={({ tag: word }: any) => (
                    <div
                      className='flex flex-row items-center justify-center gap-1 rounded border border-canopy-line bg-canopy-bg3 p-2 text-sm text-canopy-off'
                      data-testid={word.content}
                    >
                      <span>{word.id}</span>
                      <span>{word.content}</span>

                      <span onClick={handleRemoveTag(word)}>
                        <FontAwesomeIcon icon={faClose} />
                      </span>
                    </div>
                  )}
                  onChange={reorderWords}
                />
              </div>

              {/* Labelled button, same recipe as CreateMnemonics' "Copy
                phrase" -- a bare icon here read as decoration, not as
                "paste your phrase". Stays hidden once words exist, same as
                before. */}
              <div
                className={classNames('mt-3 flex justify-end', {
                  hidden: words.length > 0
                })}
              >
                <button
                  type='button'
                  onClick={handlePasteWords}
                  data-testid={DataTestIdsEnum.pasteMnemonicBtn}
                  className='flex items-center gap-2 rounded-low border border-canopy-lineStrong px-3 py-2 text-sm text-canopy-off transition-colors hover:bg-canopy-bg3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest'
                >
                  <FontAwesomeIcon icon={faPaste} className='h-3.5 w-3.5' />
                  Paste phrase
                </button>
              </div>

              {error && (
                <span className='text-danger-600 text-sm mt-1'>{error}</span>
              )}
            </div>

            <div className='w-full'>
              <label
                className='block text-sm font-medium mb-2 text-canopy-off'
                htmlFor={DataTestIdsEnum.mnemonicInput}
              >
                Type here
              </label>
              <Select
                inputId={DataTestIdsEnum.mnemonicInput}
                name={DataTestIdsEnum.mnemonicInput}
                onChange={handleAddTag as any}
                options={mnemonicWordsOptions}
                value={inputValue}
                styles={{
                  control: (base) => ({
                    ...base,
                    backgroundColor: '#030504',
                    borderColor: '#2a4235',
                    minHeight: '38px'
                  }),
                  singleValue: (base) => ({ ...base, color: '#e8f2eb' }),
                  input: (base) => ({ ...base, color: '#e8f2eb' }),
                  placeholder: (base) => ({ ...base, color: '#3f5d4c' }),
                  menu: (base) => ({
                    ...base,
                    backgroundColor: '#132218',
                    border: '1px solid #2a4235'
                  }),
                  option: (base, state) => ({
                    ...base,
                    backgroundColor: state.isFocused ? '#1c3025' : '#132218',
                    color: '#e8f2eb'
                  }),
                  indicatorSeparator: (base) => ({
                    ...base,
                    backgroundColor: '#2a4235'
                  })
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className='flex w-full flex-col items-center gap-4'>
        <Button
          className='w-full rounded-low bg-canopy-forest py-2.5 text-sm font-semibold text-canopy-off hover:bg-canopy-forestDim disabled:cursor-not-allowed disabled:opacity-50'
          type='submit'
          onClick={onSubmit}
          id='goToPassword'
          data-testid={DataTestIdsEnum.submitButton}
        >
          Continue
        </Button>

        {goToUnlockSection}
      </div>
    </div>
  );
};
