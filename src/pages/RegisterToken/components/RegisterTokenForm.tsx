import classNames from 'classnames';
import Select from 'react-select';
import { Button } from 'components/Button';
import { MxLink } from 'components/MxLink';
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useCloseToolModal } from 'hooks';
import { DataTestIdsEnum, RouteNamesEnum } from 'localConstants';
import { SendTypeEnum } from 'types';
import { getFormHasError } from 'utils';
import { useRegisterTokenForm } from '../hooks';
import { RegisterTokenFormFieldsEnum } from '../types';

export const RegisterTokenForm = () => {
  const {
    formik,
    handleOnSendTypeChange,
    isLoading,
    isNFT,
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
      <TransactionProcessingScreen
        status={transactionStatus}
        successMessage='Token registered! It will show up once confirmed on-chain.'
        failMessage='Token registration failed. Please check your balance and try again.'
        onDone={closeToolModal}
        onTryAgain={resetTransactionStatus}
      />
    );
  }

  return (
    <form onSubmit={formik.handleSubmit}>
      <div className='flex flex-col gap-4 h-full'>
        <div className='flex flex-col'>
          <label
            htmlFor={RegisterTokenFormFieldsEnum.contract}
            className='block text-sm font-bold mb-2'
          >
            Receiver:
          </label>
          <input
            className={classNames(
              'block w-full p-2 text-sm text-neutral-100 placeholder-neutral-500 border border-neutral-700 bg-neutral-900 rounded',
              {
                'border-danger-600': hasContractError
              }
            )}
            data-testid={DataTestIdsEnum.contractInput}
            id={RegisterTokenFormFieldsEnum.contract}
            name={RegisterTokenFormFieldsEnum.contract}
            onBlur={formik.handleBlur}
            onChange={formik.handleChange}
            placeholder='Enter contract'
            value={formik.values[RegisterTokenFormFieldsEnum.contract]}
          />
          {hasContractError && (
            <div
              className='text-danger-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.contractError}
            >
              {formik.errors[RegisterTokenFormFieldsEnum.contract]}
            </div>
          )}
        </div>
        <div className='flex flex-col'>
          <label
            htmlFor={RegisterTokenFormFieldsEnum.type}
            className='block text-sm font-bold mb-2'
          >
            Type:
          </label>
          <div className='flex flex-row gap-4'>
            <div>
              <input
                checked={!isNFT}
                className='mr-2 accent-brand'
                data-testid={DataTestIdsEnum.sendEsdtTypeInput}
                id={SendTypeEnum.esdt}
                name={RegisterTokenFormFieldsEnum.type}
                onChange={handleOnSendTypeChange(SendTypeEnum.esdt)}
                type='radio'
                value={SendTypeEnum.esdt}
              />
              <label htmlFor={SendTypeEnum.esdt} className='text-sm'>
                {SendTypeEnum.esdt}
              </label>
            </div>
            <div>
              <input
                checked={isNFT}
                className='mr-2 accent-brand'
                data-testid={DataTestIdsEnum.sendNFtTypeInput}
                id={SendTypeEnum.nft}
                name={RegisterTokenFormFieldsEnum.type}
                onChange={handleOnSendTypeChange(SendTypeEnum.nft)}
                type='radio'
                value={SendTypeEnum.nft}
              />
              <label htmlFor={SendTypeEnum.nft} className='text-sm'>
                {SendTypeEnum.nft}
              </label>
            </div>
          </div>
        </div>
        <div className='flex flex-col'>
          <label
            htmlFor={RegisterTokenFormFieldsEnum.token}
            className='block text-sm font-bold mb-2'
          >
            Token:
          </label>
          <div className='flex flex-col'>
            <Select
              className='text-sm'
              isLoading={isLoading}
              options={tokenOptions}
              name={RegisterTokenFormFieldsEnum.token}
              onChange={(option) =>
                formik.setFieldValue(RegisterTokenFormFieldsEnum.token, option)
              }
              onBlur={() =>
                formik.setFieldTouched(RegisterTokenFormFieldsEnum.token, true)
              }
              value={formik.values[RegisterTokenFormFieldsEnum.token]}
              styles={{
                control: (base) => ({
                  ...base,
                  backgroundColor: '#0b1410',
                  borderColor: '#2a4235',
                  minHeight: '38px'
                }),
                singleValue: (base) => ({ ...base, color: '#e8f2eb' }),
                input: (base) => ({ ...base, color: '#e8f2eb' }),
                placeholder: (base) => ({ ...base, color: '#4a6b58' }),
                menu: (base) => ({
                  ...base,
                  backgroundColor: '#132218',
                  border: '1px solid #2a4235'
                }),
                option: (base, state) => ({
                  ...base,
                  backgroundColor: state.isFocused ? '#1c3025' : '#132218',
                  color: '#e8f2eb'
                }),
                indicatorSeparator: (base) => ({
                  ...base,
                  backgroundColor: '#2a4235'
                })
              }}
            />
          </div>
        </div>
      </div>
      <div className='mt-4 flex flex-col align-middle'>
        <Button
          className='mt-4 mx-auto rounded-lg bg-brand px-4 py-2 text-neutral-900'
          data-testid={DataTestIdsEnum.sendBtn}
          type='submit'
        >
          Send
        </Button>
        <MxLink
          className='block w-full mt-2 px-4 py-2 text-sm text-center text-neutral-400'
          data-testid={DataTestIdsEnum.cancelBtn}
          to={RouteNamesEnum.dashboard}
        >
          Cancel
        </MxLink>
      </div>
    </form>
  );
};
