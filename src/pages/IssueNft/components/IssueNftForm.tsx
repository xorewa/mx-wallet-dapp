import classNames from 'classnames';
import Select from 'react-select';
import { Button } from 'components/Button';
import { MxLink } from 'components/MxLink';
import { NftEnumType } from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { getFormHasError } from 'utils';
import { useIssueNftForm } from '../hooks';
import { IssueNftFieldsEnum } from '../types';

export const IssueNftForm = () => {
  const {
    formik,
    isLoading,
    collections,
    selectedCollection,
    canCreateOnSelectedCollection,
    grantCreateRole,
    isGrantingRole
  } = useIssueNftForm();

  const checkFormHasError = getFormHasError(formik);
  const nameHasError = checkFormHasError(IssueNftFieldsEnum.name);
  const quantityHasError = checkFormHasError(IssueNftFieldsEnum.quantity);
  const royaltiesHasError = checkFormHasError(IssueNftFieldsEnum.royalties);
  const imageUrlHasError = checkFormHasError(IssueNftFieldsEnum.imageUrl);
  const collectionHasError = checkFormHasError(IssueNftFieldsEnum.collection);

  return (
    <form
      onSubmit={formik.handleSubmit}
      noValidate
      className='d-flex flex-column'
    >
      <div className='flex flex-col gap-4 h-full'>
        <div className='flex flex-col'>
          <label
            htmlFor={IssueNftFieldsEnum.collection}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Collection:
          </label>
          <Select
            className='text-sm w-full'
            id={IssueNftFieldsEnum.collection}
            isLoading={isLoading}
            options={collections}
            name={IssueNftFieldsEnum.collection}
            onChange={(option) =>
              formik.setFieldValue(IssueNftFieldsEnum.collection, option)
            }
            onBlur={() =>
              formik.setFieldTouched(IssueNftFieldsEnum.collection, true)
            }
            value={formik.values[IssueNftFieldsEnum.collection]}
            styles={{
              control: (base) => ({
                ...base,
                backgroundColor: '#0a0a0a',
                borderColor: '#404040',
                minHeight: '38px'
              }),
              singleValue: (base) => ({ ...base, color: '#e5e5e5' }),
              input: (base) => ({ ...base, color: '#e5e5e5' }),
              placeholder: (base) => ({ ...base, color: '#525252' }),
              menu: (base) => ({
                ...base,
                backgroundColor: '#202020',
                border: '1px solid #404040'
              }),
              option: (base, state) => ({
                ...base,
                backgroundColor: state.isFocused ? '#262626' : '#202020',
                color: '#e5e5e5'
              }),
              indicatorSeparator: (base) => ({
                ...base,
                backgroundColor: '#404040'
              })
            }}
          />
          {collectionHasError && (
            <div
              className='text-red-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.collectionError}
            >
              {String(formik.errors[IssueNftFieldsEnum.collection])}
            </div>
          )}
        </div>
        <div className='flex flex-col'>
          <label
            htmlFor={IssueNftFieldsEnum.name}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Name:
          </label>
          <input
            className={classNames(
              'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
              {
                'border-red-600': nameHasError
              }
            )}
            data-testid={DataTestIdsEnum.nameInput}
            id={IssueNftFieldsEnum.name}
            name={IssueNftFieldsEnum.name}
            onBlur={formik.handleBlur}
            onChange={formik.handleChange}
            placeholder='Enter name'
            value={formik.values[IssueNftFieldsEnum.name]}
          />
          {nameHasError && (
            <div
              className='text-red-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.nameError}
            >
              {formik.errors[IssueNftFieldsEnum.name]}
            </div>
          )}
        </div>
        {selectedCollection?.type === NftEnumType.SemiFungibleESDT && (
          <div className='flex flex-col'>
            <label
              htmlFor={IssueNftFieldsEnum.quantity}
              className='block text-sm font-bold mb-2 text-neutral-300'
            >
              Quantity:
            </label>
            <input
              className={classNames(
                'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
                {
                  'border-red-600': quantityHasError
                }
              )}
              data-testid={DataTestIdsEnum.quantityInput}
              id={IssueNftFieldsEnum.quantity}
              name={IssueNftFieldsEnum.quantity}
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              placeholder='Enter quantity'
              type='number'
              value={formik.values[IssueNftFieldsEnum.quantity]}
            />
            {quantityHasError && (
              <div
                className='text-red-600 text-sm mt-1'
                data-testid={DataTestIdsEnum.quantityError}
              >
                {formik.errors[IssueNftFieldsEnum.quantity]}
              </div>
            )}
          </div>
        )}
        <div className='flex flex-col'>
          <label
            htmlFor={IssueNftFieldsEnum.royalties}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Royalties:
          </label>
          <input
            className={classNames(
              'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
              {
                'border-red-600': royaltiesHasError
              }
            )}
            data-testid={DataTestIdsEnum.royaltiesInput}
            id={IssueNftFieldsEnum.royalties}
            name={IssueNftFieldsEnum.royalties}
            onBlur={formik.handleBlur}
            onChange={formik.handleChange}
            placeholder='Enter royalties'
            type='number'
            value={formik.values[IssueNftFieldsEnum.royalties]}
          />
          {royaltiesHasError && (
            <div
              className='text-red-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.royaltiesError}
            >
              {formik.errors[IssueNftFieldsEnum.royalties]}
            </div>
          )}
        </div>
        <div className='flex flex-col'>
          <label
            htmlFor={IssueNftFieldsEnum.imageUrl}
            className='block text-sm font-bold mb-2 text-neutral-300'
          >
            Image URL:
          </label>
          <input
            className={classNames(
              'block w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 text-sm text-neutral-200 placeholder-neutral-600',
              {
                'border-red-600': imageUrlHasError
              }
            )}
            data-testid={DataTestIdsEnum.imageUrlInput}
            id={IssueNftFieldsEnum.imageUrl}
            name={IssueNftFieldsEnum.imageUrl}
            onBlur={formik.handleBlur}
            onChange={formik.handleChange}
            placeholder='Enter image URL'
            value={formik.values[IssueNftFieldsEnum.imageUrl]}
          />
          {collectionHasError && (
            <div
              className='text-red-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.imageUrlError}
            >
              {formik.errors[IssueNftFieldsEnum.imageUrl]}
            </div>
          )}
        </div>
      </div>
      <div className='mt-4 flex flex-col align-middle'>
        {selectedCollection && !canCreateOnSelectedCollection && (
          <div className='text-sm text-center mb-2'>
            <p className='text-red-600 mb-2'>
              This account doesn&apos;t have the NFT create role on this
              collection yet. Issuing a collection doesn&apos;t grant it
              automatically — grant it once, then create.
            </p>
            <Button
              className='rounded-low bg-brand px-4 py-2 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
              data-testid={DataTestIdsEnum.grantCreateRoleBtn}
              disabled={isGrantingRole}
              onClick={grantCreateRole}
              type='button'
            >
              {isGrantingRole ? 'Granting role...' : 'Grant Create Role'}
            </Button>
          </div>
        )}
        <Button
          className='mt-4 w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
          data-testid={DataTestIdsEnum.issueNftBtn}
          disabled={
            Boolean(selectedCollection) && !canCreateOnSelectedCollection
          }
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
