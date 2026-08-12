import classNames from 'classnames';
import { Button } from 'components/Button';
import { MxLink } from 'components/MxLink';
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useCloseToolModal } from 'hooks';
import { DataTestIdsEnum } from 'localConstants';

import { RouteNamesEnum } from 'localConstants/routes';
import { getFormHasError } from 'utils';
import { useIssueTokenForm } from '../hooks';
import { IssueTokenFieldsEnum } from '../types';

export const IssueTokenForm = () => {
  const { formik, transactionStatus, resetTransactionStatus } =
    useIssueTokenForm();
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
  const propertyFields = [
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

  if (transactionStatus !== 'idle') {
    return (
      <TransactionProcessingScreen
        status={transactionStatus}
        successMessage='Token created! It will show up in Tokens once confirmed on-chain.'
        failMessage='Token creation failed. Please check your balance and try again.'
        onDone={closeToolModal}
        onTryAgain={resetTransactionStatus}
      />
    );
  }

  return (
    <form
      onSubmit={formik.handleSubmit}
      noValidate
      className='d-flex flex-column'
    >
      <div className='flex flex-col gap-4 h-full'>
        <div className='flex flex-col'>
          <label
            htmlFor={IssueTokenFieldsEnum.tokenName}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Name
          </label>
          <input
            className={classNames(
              'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
              {
                'border-danger-600': tokenNameHasError
              }
            )}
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
              className='text-danger-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.tokenNameError}
            >
              {formik.errors[IssueTokenFieldsEnum.tokenName]}
            </div>
          )}
        </div>
        <div className='flex flex-col'>
          <label
            htmlFor={IssueTokenFieldsEnum.tokenTicker}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Ticker
          </label>
          <input
            className={classNames(
              'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
              {
                'border-danger-600': tokenTickerHasError
              }
            )}
            data-testid={DataTestIdsEnum.tokenTickerInput}
            id={IssueTokenFieldsEnum.tokenTicker}
            name={IssueTokenFieldsEnum.tokenTicker}
            onBlur={formik.handleBlur}
            onChange={formik.handleChange}
            placeholder='Enter token ticker'
            value={formik.values[IssueTokenFieldsEnum.tokenTicker]}
          />
          {tokenTickerHasError && (
            <div
              className='text-danger-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.tokenTickerError}
            >
              {formik.errors[IssueTokenFieldsEnum.tokenTicker]}
            </div>
          )}
        </div>
        <div className='flex flex-col'>
          <label
            htmlFor={IssueTokenFieldsEnum.mintedValue}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Mint Amount
          </label>
          <input
            className={classNames(
              'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
              {
                'border-danger-600': mintedValueHasError
              }
            )}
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
              className='text-danger-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.mintedValueError}
            >
              {formik.errors[IssueTokenFieldsEnum.mintedValue]}
            </div>
          )}
        </div>
        <div className='flex flex-col'>
          <label
            htmlFor={IssueTokenFieldsEnum.numDecimals}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Decimals
          </label>
          <input
            className={classNames(
              'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
              {
                'border-danger-600': numDecimalsHasError
              }
            )}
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
              className='text-danger-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.numDecimalsError}
            >
              {formik.errors[IssueTokenFieldsEnum.numDecimals]}
            </div>
          )}
        </div>
        <div className='flex flex-col'>
          <div className='block text-sm font-bold mb-2 text-neutral-300'>
            Token properties:
          </div>
          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
            {propertyFields.map(({ field, label, testId }) => (
              <label
                className='flex items-center gap-2 text-sm text-neutral-300'
                htmlFor={field}
                key={field}
              >
                <input
                  checked={Boolean(formik.values[field])}
                  data-testid={testId}
                  id={field}
                  name={field}
                  onBlur={formik.handleBlur}
                  onChange={formik.handleChange}
                  type='checkbox'
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className='mt-4 flex flex-col align-middle'>
        <Button
          className='mt-4 w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
          data-testid={DataTestIdsEnum.issueTokenBtn}
          type='submit'
        >
          Continue
        </Button>
        <MxLink
          className='block w-full mt-2 px-4 py-2 text-sm text-center text-brand'
          data-testid={DataTestIdsEnum.cancelBtn}
          to={RouteNamesEnum.dashboard}
        >
          Cancel
        </MxLink>
      </div>
    </form>
  );
};
