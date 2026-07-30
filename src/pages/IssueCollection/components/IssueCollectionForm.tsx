import classNames from 'classnames';
import { Button } from 'components/Button';
import { MxLink } from 'components/MxLink';
import { NftEnumType } from 'lib/sdkDapp';
import { CollectionTypeByNftEnum, DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { getFormHasError } from 'utils';
import { AssetClassificationEnum } from '../../IssueToken/types';
import { useIssueCollectionForm } from '../hooks';
import { IssueCollectionFieldsEnum } from '../types';

export const IssueCollectionForm = () => {
  const { assetClassificationState, formik } = useIssueCollectionForm();
  const nft =
    CollectionTypeByNftEnum[NftEnumType.NonFungibleESDT].toUpperCase();

  const sft =
    CollectionTypeByNftEnum[NftEnumType.SemiFungibleESDT].toUpperCase();
  const meta = CollectionTypeByNftEnum[NftEnumType.MetaESDT].toUpperCase();

  const checkFormHasError = getFormHasError(formik);
  const tokenNameHasError = checkFormHasError(
    IssueCollectionFieldsEnum.tokenName
  );

  const tokenTickerHasError = checkFormHasError(
    IssueCollectionFieldsEnum.tokenTicker
  );
  const numDecimalsHasError = checkFormHasError(
    IssueCollectionFieldsEnum.numDecimals
  );
  const mrvEvidenceUriHasError = checkFormHasError(
    IssueCollectionFieldsEnum.mrvEvidenceUri
  );
  const basketDescriptionHasError = checkFormHasError(
    IssueCollectionFieldsEnum.basketDescription
  );
  const isMetaEsdt =
    formik.values[IssueCollectionFieldsEnum.tokenType] === meta;
  const regulatedAsset =
    formik.values[IssueCollectionFieldsEnum.regulatedAsset];
  const selectedAssetClassification =
    formik.values[IssueCollectionFieldsEnum.assetClassification];
  const showComplianceFields = regulatedAsset;
  const showMrvFields =
    regulatedAsset &&
    selectedAssetClassification === AssetClassificationEnum.mrv;
  const showBasketFields =
    regulatedAsset &&
    selectedAssetClassification === AssetClassificationEnum.basket;
  const propertyFields = [
    {
      field: IssueCollectionFieldsEnum.canFreeze,
      label: 'Freezable',
      testId: DataTestIdsEnum.canFreezeInput
    },
    {
      field: IssueCollectionFieldsEnum.canWipe,
      label: 'Wipeable',
      testId: DataTestIdsEnum.canWipeInput
    },
    {
      field: IssueCollectionFieldsEnum.canPause,
      label: 'Pausable',
      testId: DataTestIdsEnum.canPauseInput
    },
    {
      field: IssueCollectionFieldsEnum.canTransferNFTCreateRole,
      label: 'Transferable Create Role',
      testId: DataTestIdsEnum.canTransferNFTCreateRoleInput
    },
    {
      field: IssueCollectionFieldsEnum.canChangeOwner,
      label: 'Changeable Owner',
      testId: DataTestIdsEnum.canChangeOwnerInput
    },
    {
      field: IssueCollectionFieldsEnum.canUpgrade,
      label: 'Upgradeable',
      testId: DataTestIdsEnum.canUpgradeInput
    },
    {
      field: IssueCollectionFieldsEnum.canAddSpecialRoles,
      label: 'Can Add Special Roles',
      testId: DataTestIdsEnum.canAddSpecialRolesInput
    }
  ];

  return (
    <form
      onSubmit={formik.handleSubmit}
      noValidate
      className='d-flex flex-column'
    >
      <div className='flex flex-col gap-4 h-full'>
        <div className='flex flex-col'>
          <label
            htmlFor={IssueCollectionFieldsEnum.tokenType}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Type:
          </label>
          <div className='flex flex-row gap-4'>
            <div>
              <input
                checked={
                  formik.values[IssueCollectionFieldsEnum.tokenType] === nft
                }
                className='mr-2'
                data-testid={DataTestIdsEnum.nftTypeInput}
                id={nft}
                name={IssueCollectionFieldsEnum.tokenType}
                onChange={formik.handleChange}
                type='radio'
                value={nft}
              />
              <label htmlFor={nft} className='text-sm text-neutral-300'>
                {nft}
              </label>
            </div>
            <div>
              <input
                checked={
                  formik.values[IssueCollectionFieldsEnum.tokenType] === sft
                }
                className='mr-2'
                data-testid={DataTestIdsEnum.sftTypeInput}
                id={sft}
                name={IssueCollectionFieldsEnum.tokenType}
                onChange={formik.handleChange}
                type='radio'
                value={sft}
              />
              <label htmlFor={sft} className='text-sm text-neutral-300'>
                {sft}
              </label>
            </div>
            <div>
              <input
                checked={
                  formik.values[IssueCollectionFieldsEnum.tokenType] === meta
                }
                className='mr-2'
                data-testid={DataTestIdsEnum.metaEsdtTypeInput}
                id={meta}
                name={IssueCollectionFieldsEnum.tokenType}
                onChange={formik.handleChange}
                type='radio'
                value={meta}
              />
              <label htmlFor={meta} className='text-sm text-neutral-300'>
                {meta}
              </label>
            </div>
          </div>
        </div>
        <div className='flex flex-col'>
          <label className='flex items-center gap-2 text-sm font-bold text-neutral-300'>
            <input
              checked={regulatedAsset}
              data-testid={DataTestIdsEnum.regulatedAssetInput}
              id={IssueCollectionFieldsEnum.regulatedAsset}
              name={IssueCollectionFieldsEnum.regulatedAsset}
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              type='checkbox'
            />
            Regulated Asset
          </label>
          <div className='mt-2 rounded-low border border-neutral-700 bg-neutral-950 p-3 text-sm text-neutral-400'>
            This screen issues a standard NFT, SFT, or MetaESDT collection. When
            enabled, the regulated asset policy is registered as a Dharitri
            binding on top of the issued collection.
          </div>
        </div>
        {regulatedAsset && (
          <div className='flex flex-col'>
            <label
              htmlFor={IssueCollectionFieldsEnum.assetClassification}
              className='block text-sm font-bold mb-2 text-neutral-300'
            >
              Asset classification:
            </label>
            <select
              className='block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200'
              data-testid={DataTestIdsEnum.assetClassificationInput}
              id={IssueCollectionFieldsEnum.assetClassification}
              name={IssueCollectionFieldsEnum.assetClassification}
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
                'border-amber-700 bg-amber-950 text-amber-400':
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
            htmlFor={IssueCollectionFieldsEnum.tokenName}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Collection name:
          </label>
          <input
            className={classNames(
              'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
              {
                'border-red-600': tokenNameHasError
              }
            )}
            data-testid={DataTestIdsEnum.tokenNameInput}
            id={IssueCollectionFieldsEnum.tokenName}
            name={IssueCollectionFieldsEnum.tokenName}
            onBlur={formik.handleBlur}
            onChange={formik.handleChange}
            placeholder='Enter token name'
            value={formik.values[IssueCollectionFieldsEnum.tokenName]}
          />
          {tokenNameHasError && (
            <div
              className='text-red-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.tokenNameError}
            >
              {formik.errors[IssueCollectionFieldsEnum.tokenName]}
            </div>
          )}
        </div>
        <div className='flex flex-col'>
          <label
            htmlFor={IssueCollectionFieldsEnum.tokenTicker}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Collection ticker:
          </label>
          <input
            className={classNames(
              'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
              {
                'border-red-600': tokenTickerHasError
              }
            )}
            data-testid={DataTestIdsEnum.tokenTickerInput}
            id={IssueCollectionFieldsEnum.tokenTicker}
            name={IssueCollectionFieldsEnum.tokenTicker}
            onBlur={formik.handleBlur}
            onChange={formik.handleChange}
            placeholder='Enter token ticker'
            value={formik.values[IssueCollectionFieldsEnum.tokenTicker]}
          />
          {tokenTickerHasError && (
            <div
              className='text-red-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.tokenTickerError}
            >
              {formik.errors[IssueCollectionFieldsEnum.tokenTicker]}
            </div>
          )}
        </div>
        {isMetaEsdt && (
          <div className='flex flex-col'>
            <label
              htmlFor={IssueCollectionFieldsEnum.numDecimals}
              className='block text-sm font-bold mb-2 text-neutral-300'
            >
              Decimals:
            </label>
            <input
              className={classNames(
                'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
                {
                  'border-red-600': numDecimalsHasError
                }
              )}
              data-testid={DataTestIdsEnum.numDecimalsInput}
              id={IssueCollectionFieldsEnum.numDecimals}
              name={IssueCollectionFieldsEnum.numDecimals}
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              placeholder='Enter token decimals'
              type='number'
              value={formik.values[IssueCollectionFieldsEnum.numDecimals]}
            />
            {numDecimalsHasError && (
              <div
                className='text-red-600 text-sm mt-1'
                data-testid={DataTestIdsEnum.numDecimalsError}
              >
                {formik.errors[IssueCollectionFieldsEnum.numDecimals]}
              </div>
            )}
          </div>
        )}
        <div className='flex flex-col'>
          <div className='block text-sm font-bold mb-2 text-neutral-300'>
            Collection properties:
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
                htmlFor={IssueCollectionFieldsEnum.auditorAddress}
                className='block text-sm font-bold mb-2 text-neutral-300'
              >
                Auditor / verifier address:
              </label>
              <input
                className='block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600'
                data-testid={DataTestIdsEnum.auditorAddressInput}
                id={IssueCollectionFieldsEnum.auditorAddress}
                name={IssueCollectionFieldsEnum.auditorAddress}
                onBlur={formik.handleBlur}
                onChange={formik.handleChange}
                placeholder='Optional auditor or verifier address'
                value={formik.values[IssueCollectionFieldsEnum.auditorAddress]}
              />
            </div>
          </>
        )}
        {showMrvFields && (
          <div className='flex flex-col'>
            <label
              htmlFor={IssueCollectionFieldsEnum.mrvEvidenceUri}
              className='block text-sm font-bold mb-2 text-neutral-300'
            >
              MRV evidence URI:
            </label>
            <input
              className={classNames(
                'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
                {
                  'border-red-600': mrvEvidenceUriHasError
                }
              )}
              data-testid={DataTestIdsEnum.mrvEvidenceUriInput}
              id={IssueCollectionFieldsEnum.mrvEvidenceUri}
              name={IssueCollectionFieldsEnum.mrvEvidenceUri}
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              placeholder='ipfs://... or https://...'
              value={formik.values[IssueCollectionFieldsEnum.mrvEvidenceUri]}
            />
            {mrvEvidenceUriHasError && (
              <div className='text-red-600 text-sm mt-1'>
                {formik.errors[IssueCollectionFieldsEnum.mrvEvidenceUri]}
              </div>
            )}
          </div>
        )}
        {showBasketFields && (
          <div className='flex flex-col'>
            <label
              htmlFor={IssueCollectionFieldsEnum.basketDescription}
              className='block text-sm font-bold mb-2 text-neutral-300'
            >
              Basket composition reference:
            </label>
            <input
              className={classNames(
                'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
                {
                  'border-red-600': basketDescriptionHasError
                }
              )}
              data-testid={DataTestIdsEnum.basketDescriptionInput}
              id={IssueCollectionFieldsEnum.basketDescription}
              name={IssueCollectionFieldsEnum.basketDescription}
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              placeholder='Basket URI or composition reference'
              value={formik.values[IssueCollectionFieldsEnum.basketDescription]}
            />
            {basketDescriptionHasError && (
              <div className='text-red-600 text-sm mt-1'>
                {formik.errors[IssueCollectionFieldsEnum.basketDescription]}
              </div>
            )}
          </div>
        )}
      </div>
      <div className='mt-4 flex flex-col align-middle'>
        <Button
          className='mt-4 w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
          data-testid={DataTestIdsEnum.issueCollectionBtn}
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
