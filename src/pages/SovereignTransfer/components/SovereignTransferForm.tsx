import classNames from 'classnames';
import Select from 'react-select';
import { Button } from 'components/Button';
import { MxLink } from 'components/MxLink';
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useCloseToolModal } from 'hooks';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { TokenOptionType } from 'types';
import { getFormHasError } from 'utils';
import { useSovereignTransferForm } from '../hooks';
import {
  SovereignTransferFormFieldsEnum,
  SovereignTransferTokenType
} from '../types';

export const SovereignTransferForm = () => {
  const {
    formik,
    getCanEditNftAmount,
    getTokenAvailableAmount,
    handleAddToken,
    handleRemoveToken,
    isLoading,
    tokenOptions,
    transactionStatus,
    resetTransactionStatus
  } = useSovereignTransferForm();
  const closeToolModal = useCloseToolModal();

  const checkFormHasError = getFormHasError(formik);
  const contractHasError = checkFormHasError(
    SovereignTransferFormFieldsEnum.contract
  );

  if (transactionStatus !== 'idle') {
    return (
      <TransactionProcessingScreen
        status={transactionStatus}
        successMessage='Sent! Your transaction is now processing on-chain.'
        failMessage='That transaction failed. Please check your balance and try again.'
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
            htmlFor={SovereignTransferFormFieldsEnum.contract}
            className='block text-sm font-bold mb-2'
          >
            Contract:
          </label>
          <input
            className={classNames(
              'block w-full p-2 text-sm text-neutral-100 placeholder-neutral-500 border border-neutral-700 bg-neutral-900 rounded',
              {
                'border-danger-600': contractHasError
              }
            )}
            data-testid={DataTestIdsEnum.contractInput}
            id={SovereignTransferFormFieldsEnum.contract}
            name={SovereignTransferFormFieldsEnum.contract}
            onBlur={formik.handleBlur}
            onChange={formik.handleChange}
            placeholder='Enter contract'
            value={formik.values[SovereignTransferFormFieldsEnum.contract]}
          />
          {contractHasError && (
            <div
              className='text-danger-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.contractError}
            >
              {formik.errors[SovereignTransferFormFieldsEnum.contract]}
            </div>
          )}
        </div>
        <div className='flex flex-col'>
          <label
            htmlFor={SovereignTransferFormFieldsEnum.receiver}
            className='block text-sm font-bold mb-2'
          >
            Receiver:
          </label>
          <input
            className={classNames(
              'block w-full p-2 text-sm text-neutral-100 placeholder-neutral-500 border border-neutral-700 bg-neutral-900 rounded',
              {
                'border-danger-600': checkFormHasError(
                  SovereignTransferFormFieldsEnum.receiver
                )
              }
            )}
            data-testid={DataTestIdsEnum.receiverInput}
            id={SovereignTransferFormFieldsEnum.receiver}
            name={SovereignTransferFormFieldsEnum.receiver}
            onBlur={formik.handleBlur}
            onChange={formik.handleChange}
            placeholder='Enter receiver'
            value={formik.values[SovereignTransferFormFieldsEnum.receiver]}
          />
          {contractHasError && (
            <div
              className='text-danger-600 text-sm mt-1'
              data-testid={DataTestIdsEnum.receiverError}
            >
              {formik.errors[SovereignTransferFormFieldsEnum.receiver]}
            </div>
          )}
        </div>
        {formik.values[SovereignTransferFormFieldsEnum.tokens].map(
          (token, index, array) => {
            const amountFieldName = `${SovereignTransferFormFieldsEnum.tokens}[${index}].${SovereignTransferFormFieldsEnum.amount}`;
            const tokenFieldName = `${SovereignTransferFormFieldsEnum.tokens}[${index}].${SovereignTransferFormFieldsEnum.token}`;

            const selectedTokenOption =
              token[SovereignTransferFormFieldsEnum.token];
            const isNFT = Boolean(selectedTokenOption?.isNFT);
            const tokenTouched =
              formik.touched[SovereignTransferFormFieldsEnum.tokens]?.[index];

            const tokenError = formik.errors[
              SovereignTransferFormFieldsEnum.tokens
            ]?.[index] as unknown as SovereignTransferTokenType;

            const availableAmount =
              getTokenAvailableAmount(selectedTokenOption);
            const rawAvailableAmount = getTokenAvailableAmount(
              selectedTokenOption,
              { addCommas: false }
            );

            const canEditNftAmount = getCanEditNftAmount(selectedTokenOption);

            // Real MultiversX wallets have no separate ESDT/NFT type toggle
            // -- a single dropdown lists everything owned (see Send's own
            // rebuild). isNFT now comes from the selected option itself, so
            // picking a new token just needs to reset the amount for
            // whatever kind IT is, not a separately-tracked type field.
            const handleTokenChange = (option: TokenOptionType | null) => {
              formik.setFieldValue(tokenFieldName, option);
              formik.setFieldValue(amountFieldName, option?.isNFT ? 1 : 0);
            };

            const handleMaxClick = () => {
              formik.setFieldValue(amountFieldName, rawAvailableAmount);
            };

            const hasAmountError = tokenTouched?.amount && tokenError?.amount;

            return (
              <div className='flex flex-col' key={index}>
                <div className='flex flex-col'>
                  <label
                    htmlFor={amountFieldName}
                    className='block text-sm font-bold mb-2'
                  >
                    Amount:
                  </label>
                  <div className='flex flex-row gap-2'>
                    <div className='flex flex-col w-full'>
                      <div className='relative'>
                        <input
                          className={classNames(
                            'block w-full p-2 pr-12 text-sm text-neutral-100 placeholder-neutral-500 border border-neutral-700 bg-neutral-900 rounded',
                            {
                              'border-danger-600': hasAmountError
                            }
                          )}
                          disabled={isNFT && !canEditNftAmount}
                          data-testid={`${DataTestIdsEnum.amountInput}${index}`}
                          id={amountFieldName}
                          name={amountFieldName}
                          onBlur={formik.handleBlur}
                          onChange={formik.handleChange}
                          placeholder='Enter amount'
                          type='number'
                          value={token[SovereignTransferFormFieldsEnum.amount]}
                        />
                        {(!isNFT || canEditNftAmount) && (
                          <button
                            type='button'
                            onClick={handleMaxClick}
                            data-testid={`${DataTestIdsEnum.amountMaxBtn}${index}`}
                            className='absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-brand hover:opacity-80'
                          >
                            MAX
                          </button>
                        )}
                      </div>
                      {!hasAmountError && (
                        <div
                          className='text-sm text-neutral-500 mt-1'
                          data-testid={`${DataTestIdsEnum.availableAmount}${index}`}
                        >
                          Available: {availableAmount}{' '}
                          {token[SovereignTransferFormFieldsEnum.token]?.label}
                        </div>
                      )}
                      {hasAmountError && (
                        <div
                          className='text-danger-600 text-sm mt-1'
                          data-testid={`${DataTestIdsEnum.amountError}${index}`}
                        >
                          {tokenError?.amount}
                        </div>
                      )}
                    </div>
                    <div className='flex flex-col w-1/2'>
                      <Select
                        className='text-sm'
                        isLoading={isLoading}
                        options={tokenOptions}
                        name={tokenFieldName}
                        onChange={handleTokenChange}
                        onBlur={() =>
                          formik.setFieldTouched(tokenFieldName, true)
                        }
                        value={token[SovereignTransferFormFieldsEnum.token]}
                        styles={{
                          control: (base) => ({
                            ...base,
                            backgroundColor: '#0b1410',
                            borderColor: '#2a4235',
                            minHeight: '38px'
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#e8f2eb'
                          }),
                          input: (base) => ({ ...base, color: '#e8f2eb' }),
                          placeholder: (base) => ({
                            ...base,
                            color: '#4a6b58'
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: '#132218',
                            border: '1px solid #2a4235'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isFocused
                              ? '#1c3025'
                              : '#132218',
                            color: '#e8f2eb'
                          }),
                          indicatorSeparator: (base) => ({
                            ...base,
                            backgroundColor: '#2a4235'
                          })
                        }}
                      />
                      {tokenTouched?.[SovereignTransferFormFieldsEnum.token] &&
                        tokenError?.[SovereignTransferFormFieldsEnum.token] && (
                          <div
                            className='text-danger-600 text-sm mt-1'
                            data-testid={`${DataTestIdsEnum.tokenError}${index}`}
                          >
                            {
                              tokenError[
                                SovereignTransferFormFieldsEnum.token
                              ] as unknown as string
                            }
                          </div>
                        )}
                    </div>
                  </div>
                </div>
                <div className='flex flex-row gap-2'>
                  {index === array.length - 1 && (
                    <Button
                      className='mt-4 rounded-lg bg-brand px-4 py-2 text-neutral-900'
                      data-testid={DataTestIdsEnum.addTokenBtn}
                      onClick={handleAddToken}
                    >
                      Add token
                    </Button>
                  )}
                  {index > 0 && (
                    <Button
                      className='mt-4 rounded-lg bg-danger-600 px-4 py-2 text-white'
                      data-testid={`${DataTestIdsEnum.removeTokenBtn}${index}`}
                      onClick={handleRemoveToken(index)}
                    >
                      Remove token
                    </Button>
                  )}
                </div>
              </div>
            );
          }
        )}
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
