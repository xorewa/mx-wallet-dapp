import classNames from 'classnames';
import { NftEnumType } from 'lib/sdkDapp';
import { CollectionTypeByNftEnum, DataTestIdsEnum } from 'localConstants';
import { getFormHasError } from 'utils';
import { useIssueCollectionForm } from '../hooks';
import { IssueCollectionFieldsEnum } from '../types';

type IssueCollectionFormikType = ReturnType<
  typeof useIssueCollectionForm
>['formik'];

interface IssueCollectionFieldsProps {
  formik: IssueCollectionFormikType;
}

// The field markup shared by the standalone Issue Collection route and the
// "issue a new collection" step embedded in the Issue NFT wizard.
export const IssueCollectionFields = ({
  formik
}: IssueCollectionFieldsProps) => {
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
  const isMetaEsdt =
    formik.values[IssueCollectionFieldsEnum.tokenType] === meta;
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
      label: 'Pauseable',
      testId: DataTestIdsEnum.canPauseInput
    },
    {
      field: IssueCollectionFieldsEnum.canTransferNFTCreateRole,
      label: 'Transferable Create Role',
      testId: DataTestIdsEnum.canTransferNFTCreateRoleInput
    }
  ];

  return (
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
              className='mr-2 accent-brand'
              data-testid={DataTestIdsEnum.nftTypeInput}
              id={nft}
              name={IssueCollectionFieldsEnum.tokenType}
              onChange={formik.handleChange}
              type='radio'
              value={nft}
            />
            <label htmlFor={nft} className='text-sm text-neutral-300'>
              Fixed Quantity ({nft})
            </label>
          </div>
          <div>
            <input
              checked={
                formik.values[IssueCollectionFieldsEnum.tokenType] === sft
              }
              className='mr-2 accent-brand'
              data-testid={DataTestIdsEnum.sftTypeInput}
              id={sft}
              name={IssueCollectionFieldsEnum.tokenType}
              onChange={formik.handleChange}
              type='radio'
              value={sft}
            />
            <label htmlFor={sft} className='text-sm text-neutral-300'>
              Variable Quantity ({sft})
            </label>
          </div>
          <div>
            <input
              checked={
                formik.values[IssueCollectionFieldsEnum.tokenType] === meta
              }
              className='mr-2 accent-brand'
              data-testid={DataTestIdsEnum.metaEsdtTypeInput}
              id={meta}
              name={IssueCollectionFieldsEnum.tokenType}
              onChange={formik.handleChange}
              type='radio'
              value={meta}
            />
            <label htmlFor={meta} className='text-sm text-neutral-300'>
              Meta ESDT
            </label>
          </div>
        </div>
      </div>
      <div className='flex flex-col'>
        <label
          htmlFor={IssueCollectionFieldsEnum.tokenName}
          className='block text-sm font-bold mb-2 text-neutral-300'
        >
          Collection Name
        </label>
        <input
          className={classNames(
            'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
            {
              'border-danger-600': tokenNameHasError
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
            className='text-danger-600 text-sm mt-1'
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
          Collection
        </label>
        <input
          className={classNames(
            'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
            {
              'border-danger-600': tokenTickerHasError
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
            className='text-danger-600 text-sm mt-1'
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
                'border-danger-600': numDecimalsHasError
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
              className='text-danger-600 text-sm mt-1'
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
    </div>
  );
};
