import { Formik } from 'formik';
import { DataTestIdsEnum } from 'localConstants';
import { passwordFormSchema } from 'utils';
import { CreateRecoverPasswordFormFields } from './components';
import {
  CreateRecoverFieldNamesEnum,
  CreateRecoverPasswordPropsType,
  PasswordFormInitialValuesType,
  PasswordFormPasswordFieldType
} from './types';
import { getKeysFromMnemonic } from '../../helpers';

const initialValues: PasswordFormInitialValuesType = {
  [CreateRecoverFieldNamesEnum.password]: '',
  [CreateRecoverFieldNamesEnum.passwordRepeat]: '',
  [CreateRecoverFieldNamesEnum.check]: false
};

export const CreateRecoverPassword = ({
  mnemonic,
  onBack,
  onNext,
  setCreatedAddress,
  setKeystoreString
}: CreateRecoverPasswordPropsType) => {
  const infoSection = (
    <div className='mb-2 flex w-full flex-col items-start gap-1'>
      <h3 className='text-lg font-medium text-canopy-off'>
        Protect it with a password
      </h3>
      <p
        className='text-sm text-canopy-offDim'
        data-testid={DataTestIdsEnum.modalSubtitle}
      >
        The wallet made a secret key for you and stored it in a file. This
        password protects that Keystore file.
      </p>
    </div>
  );

  const handleSubmit = ({ password }: PasswordFormPasswordFieldType) => {
    const { publicKey, privateKey } = getKeysFromMnemonic({
      mnemonic,
      password
    });

    setCreatedAddress(publicKey);
    setKeystoreString(JSON.stringify(privateKey));
    onNext();
  };

  return (
    <Formik
      initialValues={initialValues}
      onSubmit={handleSubmit}
      validationSchema={passwordFormSchema()}
    >
      {(formikProps) => (
        <CreateRecoverPasswordFormFields
          formikProps={formikProps}
          infoSection={infoSection}
          onBack={onBack}
        />
      )}
    </Formik>
  );
};
