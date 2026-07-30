import { MouseEventHandler, useState } from 'react';
import { Formik } from 'formik';
import Select from 'react-select';
import { Button } from 'components/Button';
import { DataTestIdsEnum } from 'localConstants';
import { getCompareObject } from './getCompareObject';
import { mnemonicValidation } from './mnemonicValidation';
import { randomThree } from './randomThree';
import { mnemonicWords as allMnemonicWords } from '../../helpers';
import { SelectOptionType } from '../../types';

type KeyType = 'first' | 'second' | 'third';

type InitialValuesType = {
  [key in KeyType]: string;
};

interface CreateQuizPropsType {
  mnemonic: string;
  onBack: MouseEventHandler;
  onNext: () => void;
}

export const CreateQuiz = ({
  mnemonic,
  onBack,
  onNext
}: CreateQuizPropsType) => {
  const mnemonicArray = mnemonic.split(' ');
  const [shuffledArray] = useState<string[]>(randomThree([...mnemonicArray]));
  const initialValues: InitialValuesType = { first: '', second: '', third: '' };
  const compareObject = getCompareObject(shuffledArray, mnemonicArray);
  const validationSchema = mnemonicValidation(compareObject);

  const mnemonicWordsOptions: SelectOptionType[] = allMnemonicWords.map(
    (word) => ({
      label: word,
      value: word
    })
  );

  const onSubmit = () => {
    onNext();
  };

  return (
    <Formik
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={validationSchema}
    >
      {(props) => {
        const {
          touched,
          errors,
          isSubmitting,
          handleSubmit,
          setFieldValue,
          values
        } = props;

        return (
          <form
            onSubmit={handleSubmit}
            className='flex flex-col items-center justify-center gap-4 w-full text-neutral-300'
          >
            <div className='w-full flex flex-col items-center justify-center mb-6'>
              <p
                className='text-sm text-neutral-400 mb-6'
                data-testid={DataTestIdsEnum.modalSubtitle}
              >
                Enter the words from your Secret Phrase as indicated below.
              </p>

              <div className='flex flex-col items-center justify-center gap-4 w-full'>
                {Object.keys(initialValues).map((ordinal) => {
                  const inputKey = ordinal as keyof InitialValuesType;

                  return (
                    <div key={ordinal} className='w-full'>
                      <label
                        htmlFor={ordinal}
                        className='block text-sm font-bold mb-2 text-neutral-300'
                      >
                        Word{' '}
                        <span data-testid={`${ordinal}Label`}>
                          {
                            compareObject[ordinal as keyof InitialValuesType]
                              .label
                          }
                        </span>
                      </label>

                      <Select
                        inputId={ordinal}
                        options={mnemonicWordsOptions as any[]}
                        name={ordinal}
                        onChange={(option) => setFieldValue(ordinal, option)}
                        value={values[ordinal as keyof InitialValuesType]}
                        styles={{
                          control: (base) => ({
                            ...base,
                            backgroundColor: '#0a0a0a',
                            borderColor: '#404040',
                            minHeight: '38px'
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#e5e5e5'
                          }),
                          input: (base) => ({ ...base, color: '#e5e5e5' }),
                          placeholder: (base) => ({
                            ...base,
                            color: '#525252'
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: '#202020',
                            border: '1px solid #404040'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isFocused
                              ? '#262626'
                              : '#202020',
                            color: '#e5e5e5'
                          }),
                          indicatorSeparator: (base) => ({
                            ...base,
                            backgroundColor: '#404040'
                          })
                        }}
                      />

                      {touched[inputKey] && errors[inputKey] && (
                        <div
                          className='text-red-600 text-sm mt-1'
                          data-testid={DataTestIdsEnum.tokenError}
                        >
                          {errors[inputKey]}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <Button
              className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
              data-testid={DataTestIdsEnum.goToDownloadButton}
              disabled={isSubmitting}
              id='createWalletBtn'
              type='submit'
            >
              Continue
            </Button>

            <Button
              className='text-sm text-brand hover:underline'
              data-testid={DataTestIdsEnum.backToWordsButton}
              onClick={onBack}
            >
              Back to words
            </Button>
          </form>
        );
      }}
    </Formik>
  );
};
