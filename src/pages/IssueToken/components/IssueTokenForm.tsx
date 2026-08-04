import classNames from 'classnames';
import { Button } from 'components/Button';
import { MxLink } from 'components/MxLink';
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useCloseToolModal } from 'hooks';
import { DataTestIdsEnum } from 'localConstants';

import { RouteNamesEnum } from 'localConstants/routes';
import { getFormHasError } from 'utils';
import { useIssueTokenForm } from '../hooks';
import { AssetClassificationEnum, IssueTokenFieldsEnum } from '../types';

export const IssueTokenForm = () => {
  const {
    assetClassificationState,
    formik,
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
  const mrvEvidenceUriHasError = checkFormHasError(
    IssueTokenFieldsEnum.mrvEvidenceUri
  );
  const basketDescriptionHasError = checkFormHasError(
    IssueTokenFieldsEnum.basketDescription
  );
  const regulatedAsset = formik.values[IssueTokenFieldsEnum.regulatedAsset];
  const selectedAssetClassification =
    formik.values[IssueTokenFieldsEnum.assetClassification];
  const showComplianceFields = regulatedAsset;
  const showMrvFields =
    regulatedAsset &&
    selectedAssetClassification === AssetClassificationEnum.mrv;
  const showBasketFields =
    regulatedAsset &&
    selectedAssetClassification === AssetClassificationEnum.basket;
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
      label: 'Pausable',
      testId: DataTestIdsEnum.canPauseInput
    },
    {
      field: IssueTokenFieldsEnum.canChangeOwner,
      label: 'Changeable Owner',
      testId: DataTestIdsEnum.canChangeOwnerInput
    },
    {
      field: IssueTokenFieldsEnum.canUpgrade,
      label: 'Upgradeable',
      testId: DataTestIdsEnum.canUpgradeInput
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
          <label className='flex items-center gap-2 text-sm font-bold text-neutral-300'>
            <input
              checked={regulatedAsset}
              data-testid={DataTestIdsEnum.regulatedAssetInput}
              id={IssueTokenFieldsEnum.regulatedAsset}
              name={IssueTokenFieldsEnum.regulatedAsset}
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              type='checkbox'
            />
            Regulated Asset
          </label>
          <div className='mt-2 rounded-low border border-neutral-700 bg-neutral-950 p-3 text-sm text-neutral-400'>
            This screen issues a standard fungible ESDT. When enabled, the
            regulated asset policy is registered as a Dharitri binding on top of
            the issued token.
          </div>
        </div>
        {regulatedAsset && (
          <div className='flex flex-col'>
            <label
              htmlFor={IssueTokenFieldsEnum.assetClassification}
              className='block text-sm font-bold mb-2 text-neutral-300'
            >
              Asset classification:
            </label>
            <select
              className='block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200'
              data-testid={DataTestIdsEnum.assetClassificationInput}
              id={IssueTokenFieldsEnum.assetClassification}
              name={IssueTokenFieldsEnum.assetClassification}
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              value={selectedAssetClassification}
            >
              <option value={AssetClassificationEnum.rwa}>
                RWA / DRWA-regulated asset
              </option>
              <option value={AssetClassificationEnum.mrv}>
                MRV-backed asset
              </option>
              <option value={AssetClassificationEnum.basket}>
                Basket-backed asset
              </option>
            </select>
            <div
              className={classNames('mt-2 rounded-low border p-3 text-sm', {
                'border-neutral-700 bg-neutral-950 text-neutral-400':
                  assetClassificationState.isRegistrySupported,
                'border-warning-700 bg-warning-950 text-warning-400':
                  !assetClassificationState.isRegistrySupported
              })}
              data-testid={DataTestIdsEnum.drwaMrvCategoryNotice}
            >
              {assetClassificationState.notice}
            </div>
          </div>
        )}
        <div className='flex flex-col'>
          <label
            htmlFor={IssueTokenFieldsEnum.tokenName}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Token name:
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
            Token ticker:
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
            Mint amount:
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
            Token decimals:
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
        {showComplianceFields && (
          <>
            <div className='flex flex-col'>
              <label
                htmlFor={IssueTokenFieldsEnum.auditorAddress}
                className='block text-sm font-bold mb-2 text-neutral-300'
              >
                Auditor / verifier address:
              </label>
              <input
                className='block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600'
                data-testid={DataTestIdsEnum.auditorAddressInput}
                id={IssueTokenFieldsEnum.auditorAddress}
                name={IssueTokenFieldsEnum.auditorAddress}
                onBlur={formik.handleBlur}
                onChange={formik.handleChange}
                placeholder='Optional auditor or verifier address'
                value={formik.values[IssueTokenFieldsEnum.auditorAddress]}
              />
            </div>
          </>
        )}
        {showMrvFields && (
          <div className='flex flex-col'>
            <label
              htmlFor={IssueTokenFieldsEnum.mrvEvidenceUri}
              className='block text-sm font-bold mb-2 text-neutral-300'
            >
              MRV evidence URI:
            </label>
            <input
              className={classNames(
                'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
                {
                  'border-danger-600': mrvEvidenceUriHasError
                }
              )}
              data-testid={DataTestIdsEnum.mrvEvidenceUriInput}
              id={IssueTokenFieldsEnum.mrvEvidenceUri}
              name={IssueTokenFieldsEnum.mrvEvidenceUri}
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              placeholder='ipfs://... or https://...'
              value={formik.values[IssueTokenFieldsEnum.mrvEvidenceUri]}
            />
            {mrvEvidenceUriHasError && (
              <div className='text-danger-600 text-sm mt-1'>
                {formik.errors[IssueTokenFieldsEnum.mrvEvidenceUri]}
              </div>
            )}
          </div>
        )}
        {showBasketFields && (
          <div className='flex flex-col'>
            <label
              htmlFor={IssueTokenFieldsEnum.basketDescription}
              className='block text-sm font-bold mb-2 text-neutral-300'
            >
              Basket composition reference:
            </label>
            <input
              className={classNames(
                'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
                {
                  'border-danger-600': basketDescriptionHasError
                }
              )}
              data-testid={DataTestIdsEnum.basketDescriptionInput}
              id={IssueTokenFieldsEnum.basketDescription}
              name={IssueTokenFieldsEnum.basketDescription}
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              placeholder='Basket URI or composition reference'
              value={formik.values[IssueTokenFieldsEnum.basketDescription]}
            />
            {basketDescriptionHasError && (
              <div className='text-danger-600 text-sm mt-1'>
                {formik.errors[IssueTokenFieldsEnum.basketDescription]}
              </div>
            )}
          </div>
        )}
      </div>
      <div className='mt-4 flex flex-col align-middle'>
        <Button
          className='mt-4 w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
          data-testid={DataTestIdsEnum.issueTokenBtn}
          disabled={!assetClassificationState.isRegistrySupported}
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
