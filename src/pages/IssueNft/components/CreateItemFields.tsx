import classNames from 'classnames';
import { Button } from 'components/Button';
import { NftEnumType } from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';
import { getFormHasError } from 'utils';
import { useIssueNftForm } from '../hooks';
import { IssueNftFieldsEnum } from '../types';

type IssueNftFormReturnType = ReturnType<typeof useIssueNftForm>;

interface CreateItemFieldsProps {
  formik: IssueNftFormReturnType['formik'];
  selectedCollection: IssueNftFormReturnType['selectedCollection'];
}

export const CreateItemFields = ({
  formik,
  selectedCollection
}: CreateItemFieldsProps) => {
  const checkFormHasError = getFormHasError(formik);
  const nameHasError = checkFormHasError(IssueNftFieldsEnum.name);
  const quantityHasError = checkFormHasError(IssueNftFieldsEnum.quantity);
  const royaltiesHasError = checkFormHasError(IssueNftFieldsEnum.royalties);
  const imageUrlHasError = checkFormHasError(IssueNftFieldsEnum.imageUrl);

  return (
    <form
      onSubmit={formik.handleSubmit}
      noValidate
      className='d-flex flex-column'
    >
      <div className='flex flex-col gap-4 h-full'>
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
                'border-danger-600': nameHasError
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
              className='text-danger-600 text-sm mt-1'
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
                  'border-danger-600': quantityHasError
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
                className='text-danger-600 text-sm mt-1'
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
                'border-danger-600': royaltiesHasError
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
              className='text-danger-600 text-sm mt-1'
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
                'border-danger-600': imageUrlHasError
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
          {imageUrlHasError && (
            <div
              className='text-danger-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.imageUrlError}
            >
              {formik.errors[IssueNftFieldsEnum.imageUrl]}
            </div>
          )}
        </div>
      </div>
      <Button
        className='mt-4 w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
        data-testid={DataTestIdsEnum.issueNftBtn}
        type='submit'
      >
        Continue
      </Button>
    </form>
  );
};
