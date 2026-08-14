import classNames from 'classnames';
import { Button } from 'components/Button';
import { PasswordVisibilityToggle } from 'components/PasswordVisibilityToggle';
import { useBooleanStateToggle } from 'hooks';
import { DataTestIdsEnum } from 'localConstants';
import { getFormHasError } from 'utils';

import {
  CreateRecoverPasswordFormFieldsPropsType,
  CreateRecoverPasswordFormFieldType
} from './createRecoverPasswordFormFields.types';
import { CreateRecoverFieldNamesEnum } from '../types';

export const CreateRecoverPasswordFormFields = ({
  formikProps,
  infoSection,
  onBack
}: CreateRecoverPasswordFormFieldsPropsType) => {
  const { isSet, toggleState } = useBooleanStateToggle(false);

  const fields: CreateRecoverPasswordFormFieldType[] = [
    {
      label: 'Password',
      type: 'password',
      name: CreateRecoverFieldNamesEnum.password
    },
    {
      label: 'Confirm Password',
      type: 'password',
      name: CreateRecoverFieldNamesEnum.passwordRepeat
    }
  ];

  return (
    <form
      data-testid={DataTestIdsEnum.createPasswordForm}
      onSubmit={formikProps.handleSubmit}
      className='flex min-h-full flex-col items-center justify-start gap-4 w-full text-canopy-off'
    >
      <div className='w-full flex-1'>
        {infoSection}

        <div className='flex flex-col items-center justify-center gap-4 w-full'>
          {fields.map((field, index) => {
            const checkFormHasError = getFormHasError(formikProps);
            const hasError = checkFormHasError(field.name);

            return (
              <div key={field.name} className='w-full flex flex-col relative'>
                <label
                  htmlFor={field.name}
                  className='mb-2 block text-sm font-medium text-canopy-off'
                >
                  {field.label}
                </label>
                <input
                  autoFocus={index === 0}
                  className={classNames(
                    'block w-full rounded-low border border-canopy-line bg-canopy-bg p-2 text-sm text-canopy-off placeholder-canopy-offDim relative',
                    {
                      'border-danger-600': hasError
                    }
                  )}
                  data-testid={DataTestIdsEnum[field.name]}
                  id={field.name}
                  onBlur={formikProps.handleBlur}
                  onChange={formikProps.handleChange}
                  type={isSet ? 'text' : field.type}
                />
                {field.name.startsWith(
                  CreateRecoverFieldNamesEnum.password
                ) && (
                  <PasswordVisibilityToggle
                    isVisible={isSet}
                    onVisibilityChange={toggleState}
                  />
                )}
                {hasError && (
                  <div
                    data-testid={DataTestIdsEnum.passwordError}
                    className='text-danger-600 text-sm mt-1'
                  >
                    {formikProps.errors[field.name]}
                  </div>
                )}

                {!hasError && (
                  <span className='text-sm text-canopy-offDim mt-1'>
                    At least 8 characters, an uppercase letter, a symbol & a
                    number.
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className='flex w-full gap-3'>
        <Button
          type='button'
          className='flex-1 rounded-low border border-canopy-lineStrong py-2.5 text-sm font-semibold text-canopy-off hover:bg-canopy-bg3'
          onClick={onBack}
        >
          Back
        </Button>
        <Button
          className='flex-[2] rounded-low bg-canopy-forest py-2.5 text-sm font-semibold text-canopy-off hover:bg-canopy-forestDim disabled:cursor-not-allowed disabled:opacity-50'
          data-testid={DataTestIdsEnum.submitButton}
          disabled={!formikProps.isValid}
          id='createWalletBtn'
          type='submit'
        >
          Continue
        </Button>
      </div>
    </form>
  );
};
