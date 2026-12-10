import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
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
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useCloseToolModal } from 'hooks';
import { DataTestIdsEnum } from 'localConstants';

import { RouteNamesEnum } from 'localConstants/routes';
import { getFormHasError } from 'utils';
import { useIssueTokenForm } from '../hooks';
import { IssueTokenFieldsEnum } from '../types';

// Property names and order match the real ESDT flags exactly (canFreeze,
// canWipe, canPause, canUpgrade, canChangeOwner, canAddSpecialRoles) and the
// real mainnet wallet's own labels for them -- confirmed against a live
// screenshot of wallet.multiversx.com's Issue Token screen. Only the layout
// (paired fields, field recipe, shell) follows the mockup; these names are
// real protocol terms and are not renamed.
const permissionFields = [
  {
    field: IssueTokenFieldsEnum.canFreeze,
    label: 'Freezable',
    testId: DataTestIdsEnum.canFreezeInput
  },
  {
    field: IssueTokenFieldsEnum.canWipe,
    label: 'Wipeable',
    testId: DataTestIdsEnum.canWipeInput
  },
  {
    field: IssueTokenFieldsEnum.canPause,
    label: 'Pauseable',
    testId: DataTestIdsEnum.canPauseInput
  },
  {
    field: IssueTokenFieldsEnum.canUpgrade,
    label: 'Upgradeable',
    testId: DataTestIdsEnum.canUpgradeInput
  },
  {
    field: IssueTokenFieldsEnum.canChangeOwner,
    label: 'Changeable Owner',
    testId: DataTestIdsEnum.canChangeOwnerInput
  },
  {
    field: IssueTokenFieldsEnum.canAddSpecialRoles,
    label: 'Can Add Special Roles',
    testId: DataTestIdsEnum.canAddSpecialRolesInput
  }
];

export const IssueTokenForm = () => {
  const {
    formik,
    goToDetails,
    goToReview,
    step,
    transactionStatus,
    resetTransactionStatus
  } = useIssueTokenForm();
  const closeToolModal = useCloseToolModal();

  const checkFormHasError = getFormHasError(formik);
  const tokenNameHasError = checkFormHasError(IssueTokenFieldsEnum.tokenName);
  const tokenTickerHasError = checkFormHasError(
    IssueTokenFieldsEnum.tokenTicker
  );
  const mintedValueHasError = checkFormHasError(
    IssueTokenFieldsEnum.mintedValue
  );
  const numDecimalsHasError = checkFormHasError(
    IssueTokenFieldsEnum.numDecimals
  );

  if (transactionStatus !== 'idle') {
    return (
      <FeaturePageLayout title='New token'>
        <TransactionProcessingScreen
          status={transactionStatus}
          successMessage='Token created! It will show up in Tokens once confirmed on-chain.'
          failMessage='Token creation failed. Please check your balance and try again.'
          onDone={closeToolModal}
          onTryAgain={resetTransactionStatus}
        />
      </FeaturePageLayout>
    );
  }

  const tokenTicker = formik.values[IssueTokenFieldsEnum.tokenTicker];

  return (
    <FeaturePageLayout
      title='New token'
      stepLabel={
        step === 'details' ? 'Step 1 of 2 · Details' : 'Step 2 of 2 · Review'
      }
      progress={step === 'details' ? 0.5 : 1}
    >
      {step === 'details' && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            goToReview();
          }}
        >
          <div className='flex flex-col gap-[18px]'>
            <p className='text-sm text-canopy-offDim'>
              This form issues standard ESDT tokens only.
            </p>
            <div className='flex gap-3'>
              <div className='flex-[2]'>
                <label
                  htmlFor={IssueTokenFieldsEnum.tokenName}
                  className={classNames(fieldLabelClassName, 'mb-[7px]')}
                >
                  Name
                </label>
                <input
                  className={classNames(fieldWellClassName, {
                    'border-danger-600': tokenNameHasError
                  })}
                  data-testid={DataTestIdsEnum.tokenNameInput}
                  id={IssueTokenFieldsEnum.tokenName}
                  name={IssueTokenFieldsEnum.tokenName}
                  onBlur={formik.handleBlur}
                  onChange={formik.handleChange}
                  placeholder='Enter token name'
                  value={formik.values[IssueTokenFieldsEnum.tokenName]}
                />
                {tokenNameHasError && (
                  <div
                    className='mt-1.5 text-sm text-danger-600'
                    data-testid={DataTestIdsEnum.tokenNameError}
                  >
                    {formik.errors[IssueTokenFieldsEnum.tokenName]}
                  </div>
                )}
              </div>
              <div className='flex-1'>
                <label
                  htmlFor={IssueTokenFieldsEnum.tokenTicker}
                  className={classNames(fieldLabelClassName, 'mb-[7px]')}
                >
                  Ticker
                </label>
                <input
                  className={classNames(fieldWellClassName, 'font-canopyMono', {
                    'border-danger-600': tokenTickerHasError
                  })}
                  data-testid={DataTestIdsEnum.tokenTickerInput}
                  id={IssueTokenFieldsEnum.tokenTicker}
                  name={IssueTokenFieldsEnum.tokenTicker}
                  onBlur={formik.handleBlur}
                  onChange={formik.handleChange}
                  placeholder='TICKER'
                  value={tokenTicker}
                />
                {tokenTickerHasError && (
                  <div
                    className='mt-1.5 text-sm text-danger-600'
                    data-testid={DataTestIdsEnum.tokenTickerError}
                  >
                    {formik.errors[IssueTokenFieldsEnum.tokenTicker]}
                  </div>
                )}
              </div>
            </div>

            <div className='flex gap-3'>
              <div className='flex-1'>
                <label
                  htmlFor={IssueTokenFieldsEnum.mintedValue}
                  className={classNames(fieldLabelClassName, 'mb-[7px]')}
                >
                  Supply
                </label>
                <input
                  className={classNames(fieldWellClassName, {
                    'border-danger-600': mintedValueHasError
                  })}
                  data-testid={DataTestIdsEnum.mintedValueInput}
                  id={IssueTokenFieldsEnum.mintedValue}
                  name={IssueTokenFieldsEnum.mintedValue}
                  onBlur={formik.handleBlur}
                  onChange={formik.handleChange}
                  placeholder='Enter minted amount'
                  type='number'
                  value={formik.values[IssueTokenFieldsEnum.mintedValue]}
                />
                {mintedValueHasError && (
                  <div
                    className='mt-1.5 text-sm text-danger-600'
                    data-testid={DataTestIdsEnum.mintedValueError}
                  >
                    {formik.errors[IssueTokenFieldsEnum.mintedValue]}
                  </div>
                )}
              </div>
              <div className='flex-1'>
                <label
                  htmlFor={IssueTokenFieldsEnum.numDecimals}
                  className={classNames(fieldLabelClassName, 'mb-[7px]')}
                >
                  Decimals
                </label>
                <input
                  className={classNames(fieldWellClassName, {
                    'border-danger-600': numDecimalsHasError
                  })}
                  data-testid={DataTestIdsEnum.numDecimalsInput}
                  id={IssueTokenFieldsEnum.numDecimals}
                  name={IssueTokenFieldsEnum.numDecimals}
                  onBlur={formik.handleBlur}
                  onChange={formik.handleChange}
                  placeholder='Enter token decimals'
                  type='number'
                  value={formik.values[IssueTokenFieldsEnum.numDecimals]}
                />
                {numDecimalsHasError && (
                  <div
                    className='mt-1.5 flex items-center gap-[7px] text-[13px] text-danger-400'
                    data-testid={DataTestIdsEnum.numDecimalsError}
                  >
                    <FontAwesomeIcon
                      icon={faCircleExclamation}
                      className='h-[11px] w-[11px]'
                    />
                    {formik.errors[IssueTokenFieldsEnum.numDecimals]}
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className={classNames(fieldLabelClassName, 'mb-[9px]')}>
                Permissions you keep after minting
              </div>
              <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                {permissionFields.map(({ field, label, testId }) => {
                  const checked = Boolean(formik.values[field]);
                  return (
                    <label
                      className={classNames(
                        'flex items-center gap-2.5 rounded-[8px] border px-3 py-2.5 text-[13.5px]',
                        checked
                          ? 'border-canopy-forestDim bg-canopy-forest/10 text-canopy-off'
                          : 'border-canopy-line text-canopy-offDim'
                      )}
                      htmlFor={field}
                      key={field}
                    >
                      <input
                        checked={checked}
                        className='accent-brand'
                        data-testid={testId}
                        id={field}
                        name={field}
                        onBlur={formik.handleBlur}
                        onChange={formik.handleChange}
                        type='checkbox'
                      />
                      {label}
                    </label>
                  );
                })}
              </div>
              <p className='mt-2.5 text-[12.5px] leading-[1.5] text-canopy-offDim'>
                Issued on-chain as an ESDT. Permissions are set once at creation
                — only "Upgrade later" can change them afterwards.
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
              data-testid={DataTestIdsEnum.issueTokenBtn}
              type='submit'
            >
              Review
            </Button>
          </div>
        </form>
      )}

      {step === 'review' && (
        <>
          <div className='flex flex-col gap-[18px]'>
            <div className='flex gap-6'>
              <div className='flex-[2]'>
                <div className={classNames(fieldLabelClassName, 'mb-[7px]')}>
                  Name
                </div>
                <div className='text-lg font-medium text-canopy-off'>
                  {formik.values[IssueTokenFieldsEnum.tokenName]}
                </div>
              </div>
              <div className='flex-1'>
                <div className={classNames(fieldLabelClassName, 'mb-[7px]')}>
                  Ticker
                </div>
                <div className='font-canopyMono text-lg font-medium text-canopy-off'>
                  {tokenTicker}
                </div>
              </div>
            </div>
            <div className='flex gap-6'>
              <div className='flex-1'>
                <div className={classNames(fieldLabelClassName, 'mb-[7px]')}>
                  Supply
                </div>
                <div className='text-lg font-medium text-canopy-off'>
                  {formik.values[IssueTokenFieldsEnum.mintedValue]}
                </div>
              </div>
              <div className='flex-1'>
                <div className={classNames(fieldLabelClassName, 'mb-[7px]')}>
                  Decimals
                </div>
                <div className='text-lg font-medium text-canopy-off'>
                  {formik.values[IssueTokenFieldsEnum.numDecimals]}
                </div>
              </div>
            </div>
            <div>
              <div className={classNames(fieldLabelClassName, 'mb-[7px]')}>
                Permissions you keep after minting
              </div>
              <div className='flex flex-wrap gap-1.5'>
                {permissionFields
                  .filter(({ field }) => Boolean(formik.values[field]))
                  .map(({ field, label }) => (
                    <span
                      key={field}
                      className='rounded-full border border-canopy-forestDim bg-canopy-forest/10 px-2.5 py-1 text-[12.5px] text-canopy-off'
                    >
                      {label}
                    </span>
                  ))}
                {permissionFields.every(
                  ({ field }) => !formik.values[field]
                ) && (
                  <span className='text-[13px] text-canopy-offDim'>None</span>
                )}
              </div>
            </div>
          </div>

          <div className={featurePageLayoutActionRowClassName}>
            <button
              type='button'
              className={featurePageLayoutCancelClassName}
              data-testid={DataTestIdsEnum.issueTokenBackBtn}
              onClick={goToDetails}
            >
              Back
            </button>
            <Button
              className={featurePageLayoutCommitClassName}
              data-testid={DataTestIdsEnum.confirmBtn}
              disabled={formik.isSubmitting}
              onClick={() => formik.submitForm()}
              type='button'
            >
              Create {tokenTicker || 'token'}
            </Button>
          </div>
        </>
      )}
    </FeaturePageLayout>
  );
};
