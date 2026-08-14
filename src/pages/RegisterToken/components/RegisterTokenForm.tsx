import classNames from 'classnames';
import { Button } from 'components/Button';
import {
  FeaturePageLayout,
  featurePageLayoutActionRowClassName,
  featurePageLayoutCancelClassName,
  featurePageLayoutCommitClassName,
  featurePageLayoutFieldLabelClassName as fieldLabelClassName,
  featurePageLayoutFieldWellClassName as fieldWellClassName
} from 'components/Layout/FeaturePageLayout';
import { MxLink } from 'components/MxLink';
import { TokenPickerButton } from 'components/TokenPickerButton';
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useCloseToolModal } from 'hooks';
import { DataTestIdsEnum, RouteNamesEnum } from 'localConstants';
import { getFormHasError } from 'utils';
import { useRegisterTokenForm } from '../hooks';
import { RegisterTokenFormFieldsEnum } from '../types';

export const RegisterTokenForm = () => {
  const {
    formik,
    isLoading,
    tokenOptions,
    transactionStatus,
    resetTransactionStatus
  } = useRegisterTokenForm();
  const closeToolModal = useCloseToolModal();

  const checkFormHasError = getFormHasError(formik);
  const hasContractError = checkFormHasError(
    RegisterTokenFormFieldsEnum.contract
  );

  if (transactionStatus !== 'idle') {
    return (
      <FeaturePageLayout title='Import an existing asset'>
        <TransactionProcessingScreen
          status={transactionStatus}
          successMessage='Token registered! It will show up once confirmed on-chain.'
          failMessage='Token registration failed. Please check your balance and try again.'
          onDone={closeToolModal}
          onTryAgain={resetTransactionStatus}
        />
      </FeaturePageLayout>
    );
  }

  const selectedToken = formik.values[RegisterTokenFormFieldsEnum.token];

  return (
    <FeaturePageLayout
      title='Import an existing asset'
      stepLabel='Cross-chain asset'
    >
      <form onSubmit={formik.handleSubmit}>
        <div className='flex flex-col gap-[18px]'>
          <p className='text-[13.5px] leading-[1.6] text-canopy-offDim'>
            Registers an asset that already exists on another chain so it can
            move here. Registration isn't creation — tokens are created on
            RWAplatform or MRVplatform using this wallet's address.
          </p>
          <div>
            <label
              htmlFor={RegisterTokenFormFieldsEnum.contract}
              className={classNames(fieldLabelClassName, 'mb-[7px]')}
            >
              Registrar contract
            </label>
            <input
              className={classNames(fieldWellClassName, {
                'border-danger-600': hasContractError
              })}
              data-testid={DataTestIdsEnum.contractInput}
              id={RegisterTokenFormFieldsEnum.contract}
              name={RegisterTokenFormFieldsEnum.contract}
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              placeholder='Enter registrar contract'
              value={formik.values[RegisterTokenFormFieldsEnum.contract]}
            />
            {hasContractError && (
              <div
                className='mt-1.5 text-sm text-danger-600'
                data-testid={DataTestIdsEnum.contractError}
              >
                {formik.errors[RegisterTokenFormFieldsEnum.contract]}
              </div>
            )}
          </div>
          <div>
            <label
              htmlFor={RegisterTokenFormFieldsEnum.token}
              className={classNames(fieldLabelClassName, 'mb-[7px]')}
            >
              Asset
            </label>
            <TokenPickerButton
              options={tokenOptions}
              value={selectedToken}
              isLoading={isLoading}
              onChange={(option) =>
                formik.setFieldValue(RegisterTokenFormFieldsEnum.token, option)
              }
              onBlur={() =>
                formik.setFieldTouched(RegisterTokenFormFieldsEnum.token, true)
              }
              triggerClassName='w-full'
              listClassName='w-full'
              triggerTestId={DataTestIdsEnum.registerTokenAssetPicker}
            />
            <p className='mt-1.5 text-[12.5px] text-canopy-offDim'>
              The list covers everything this account holds — tokens and NFTs
              alike, so there's no type toggle to get wrong.
            </p>
          </div>
        </div>

        <div className={featurePageLayoutActionRowClassName}>
          <MxLink
            className={featurePageLayoutCancelClassName}
            data-testid={DataTestIdsEnum.cancelBtn}
            to={RouteNamesEnum.dashboard}
          >
            Cancel
          </MxLink>
          <Button
            className={featurePageLayoutCommitClassName}
            data-testid={DataTestIdsEnum.sendBtn}
            type='submit'
          >
            Import {selectedToken?.label ?? 'asset'}
          </Button>
        </div>
      </form>
    </FeaturePageLayout>
  );
};
