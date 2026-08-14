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
            className='flex min-h-full w-full flex-col items-center justify-start gap-4 text-canopy-off'
          >
            <div className='w-full flex-1'>
              <div className='mb-6 flex w-full flex-col items-start gap-1'>
                <h3 className='text-lg font-medium text-canopy-off'>
                  Confirm your phrase
                </h3>
                <p
                  className='text-sm text-canopy-offDim'
                  data-testid={DataTestIdsEnum.modalSubtitle}
                >
                  Enter the words from your secret phrase as indicated below.
                </p>
              </div>

              <div className='flex flex-col items-center justify-center gap-4 w-full'>
                {Object.keys(initialValues).map((ordinal) => {
                  const inputKey = ordinal as keyof InitialValuesType;

                  return (
                    <div key={ordinal} className='w-full'>
                      <label
                        htmlFor={ordinal}
                        className='mb-2 block text-sm font-medium text-canopy-off'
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
                            backgroundColor: '#030504',
                            borderColor: '#2a4235',
                            minHeight: '38px'
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#e8f2eb'
                          }),
                          input: (base) => ({ ...base, color: '#e8f2eb' }),
                          placeholder: (base) => ({
                            ...base,
                            color: '#3f5d4c'
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: '#132218',
                            border: '1px solid #2a4235'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isFocused
                              ? '#1c3025'
                              : '#132218',
                            color: '#e8f2eb'
                          }),
                          indicatorSeparator: (base) => ({
                            ...base,
                            backgroundColor: '#2a4235'
                          })
                        }}
                      />

                      {touched[inputKey] && errors[inputKey] && (
                        <div
                          className='text-danger-600 text-sm mt-1'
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

            <div className='flex w-full gap-3'>
              <Button
                className='flex-1 rounded-low border border-canopy-lineStrong py-2.5 text-sm font-semibold text-canopy-off hover:bg-canopy-bg3'
                data-testid={DataTestIdsEnum.backToWordsButton}
                onClick={onBack}
              >
                Back
              </Button>
              <Button
                className='flex-[2] rounded-low bg-canopy-forest py-2.5 text-sm font-semibold text-canopy-off hover:bg-canopy-forestDim disabled:cursor-not-allowed disabled:opacity-50'
                data-testid={DataTestIdsEnum.goToDownloadButton}
                disabled={isSubmitting}
                id='createWalletBtn'
                type='submit'
              >
                Continue
              </Button>
            </div>
          </form>
        );
      }}
    </Formik>
  );
};
