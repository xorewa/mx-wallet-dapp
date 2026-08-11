import { useState } from 'react';
import {
  faChevronDown,
  faChevronRight
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import BigNumber from 'bignumber.js';
import classNames from 'classnames';
import Select from 'react-select';
import { Button } from 'components/Button';
import { MxLink } from 'components/MxLink';
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useCloseToolModal } from 'hooks';
import { FormatAmount, GAS_PRICE } from 'lib/sdkDapp';
import { DECIMALS } from 'lib/sdkDappUtils';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { getFormHasError } from 'utils';
import { useSendForm } from '../hooks';
import { FormFieldsEnum } from '../types';

// Real MultiversX wallets keep gas price fixed (never user-editable) and only
// let gas limit be adjusted, tucked behind an "advanced" toggle most sends
// never need to open -- confirmed live against the actual devnet wallet.
const formatGasLimitForDisplay = (value: number | string) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) && value !== ''
    ? numeric.toLocaleString('en-US')
    : String(value);
};

export const SendForm = () => {
  const {
    availableAmount,
    rawAvailableAmount,
    canEditNftAmount,
    drwaSendNotice,
    formik,
    goToDetails,
    goToSummary,
    handleOnDataChange,
    isDrwaSendBlocked,
    isEgldToken,
    isLoading,
    isNFT,
    step,
    tokenOptions,
    transactionStatus,
    resetTransactionStatus
  } = useSendForm();
  const closeToolModal = useCloseToolModal();
  const [isFeeExpanded, setIsFeeExpanded] = useState(false);

  const checkFormHasError = getFormHasError(formik);
  const receiverHasError = checkFormHasError(FormFieldsEnum.receiver);
  const amountHasError = checkFormHasError(FormFieldsEnum.amount);
  const tokenHasError = checkFormHasError(FormFieldsEnum.token);
  const gasLimitHasError = checkFormHasError(FormFieldsEnum.gasLimit);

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

  const selectedTicker = formik.values[FormFieldsEnum.token]?.label ?? '';
  const gasLimitValue = formik.values[FormFieldsEnum.gasLimit];
  const feeWei = new BigNumber(Number(gasLimitValue) || 0)
    .multipliedBy(GAS_PRICE)
    .toFixed(0);

  const handleGasLimitChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value.replace(/,/g, '');
    if (raw === '' || /^\d+$/.test(raw)) {
      formik.setFieldValue(
        FormFieldsEnum.gasLimit,
        raw === '' ? '' : Number(raw)
      );
    }
  };

  // For EGLD, the network fee is paid out of the same balance being sent --
  // filling in the full available amount would make the transaction itself
  // fail with insufficient balance once the fee is added on top. Verified
  // live against the real MultiversX wallet's own Send screen: it shows a
  // "MAX" quick-fill inside the amount field, positioned before the token
  // selector. For any other token, the fee is paid in EGLD separately, so
  // the full raw balance is safe to fill in as-is.
  const handleMaxClick = () => {
    if (isNFT) {
      formik.setFieldValue(FormFieldsEnum.amount, rawAvailableAmount);
      return;
    }

    if (isEgldToken) {
      const feeInEgld = new BigNumber(feeWei).dividedBy(
        new BigNumber(10).pow(DECIMALS)
      );
      const maxSendable = BigNumber.max(
        0,
        new BigNumber(rawAvailableAmount || 0).minus(feeInEgld)
      );
      formik.setFieldValue(FormFieldsEnum.amount, maxSendable.toFixed());
      return;
    }

    formik.setFieldValue(FormFieldsEnum.amount, rawAvailableAmount);
  };

  const receiverAddress = formik.values[FormFieldsEnum.receiver];
  const dataValue = formik.values[FormFieldsEnum.data];

  return (
    <div className='flex flex-col gap-4 h-full'>
      <div className='mb-1 flex items-center justify-center gap-8 text-xs text-neutral-500'>
        <span
          className={classNames({ 'text-neutral-100': step === 'details' })}
        >
          1. Transaction Details
        </span>
        <span
          className={classNames({ 'text-neutral-100': step === 'summary' })}
        >
          2. Transaction Summary
        </span>
      </div>

      {step === 'details' && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            goToSummary();
          }}
        >
          <div className='flex flex-col gap-4 h-full'>
            <div className='flex flex-col'>
              <label
                htmlFor={FormFieldsEnum.receiver}
                className='block text-sm font-bold mb-2'
              >
                Receiver:
              </label>
              <input
                className={classNames(
                  'block w-full p-2 text-sm text-neutral-100 placeholder-neutral-500 border border-neutral-700 bg-neutral-900 rounded',
                  {
                    'border-danger-600': receiverHasError
                  }
                )}
                data-testid={DataTestIdsEnum.receiverInput}
                id={FormFieldsEnum.receiver}
                name={FormFieldsEnum.receiver}
                onBlur={formik.handleBlur}
                onChange={formik.handleChange}
                placeholder='Enter receiver'
                value={receiverAddress}
              />
              {receiverHasError && (
                <div
                  className='text-danger-600 text-sm mt-1'
                  data-testid={DataTestIdsEnum.receiverError}
                >
                  {formik.errors[FormFieldsEnum.receiver]}
                </div>
              )}
            </div>
            <div className='flex flex-col'>
              <div className='mb-2 flex items-center justify-between'>
                <label
                  htmlFor={FormFieldsEnum.amount}
                  className='block text-sm font-bold'
                >
                  Amount:
                </label>
                {formik.values[FormFieldsEnum.token] && (
                  <span
                    className='text-sm text-neutral-500'
                    data-testid={DataTestIdsEnum.availableAmount}
                  >
                    Available: {availableAmount} {selectedTicker}
                  </span>
                )}
              </div>
              <div className='flex flex-row gap-2'>
                <div className='relative w-full'>
                  <input
                    className={classNames(
                      'block w-full p-2 pr-12 text-sm text-neutral-100 placeholder-neutral-500 border border-neutral-700 bg-neutral-900 rounded',
                      {
                        'border-danger-600': amountHasError
                      }
                    )}
                    disabled={isNFT && !canEditNftAmount}
                    data-testid={DataTestIdsEnum.amountInput}
                    id={FormFieldsEnum.amount}
                    name={FormFieldsEnum.amount}
                    onBlur={formik.handleBlur}
                    onChange={formik.handleChange}
                    placeholder='Amount'
                    type='number'
                    value={formik.values[FormFieldsEnum.amount]}
                  />
                  {(!isNFT || canEditNftAmount) && (
                    <button
                      type='button'
                      onClick={handleMaxClick}
                      data-testid={DataTestIdsEnum.amountMaxBtn}
                      className='absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-brand hover:opacity-80'
                    >
                      MAX
                    </button>
                  )}
                </div>
                <div className='flex flex-col w-1/2'>
                  <Select
                    className='text-sm'
                    inputId='send-token-select'
                    isLoading={isLoading}
                    options={tokenOptions}
                    name={FormFieldsEnum.token}
                    onChange={(option) =>
                      formik.setFieldValue(FormFieldsEnum.token, option)
                    }
                    onBlur={() =>
                      formik.setFieldTouched(FormFieldsEnum.token, true)
                    }
                    value={formik.values[FormFieldsEnum.token]}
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
                  {tokenHasError && (
                    <div
                      className='text-danger-600 text-sm mt-1'
                      data-testid={DataTestIdsEnum.tokenError}
                    >
                      {formik.errors[FormFieldsEnum.token]}
                    </div>
                  )}
                </div>
              </div>
              {amountHasError && (
                <div
                  className='text-danger-600 text-sm mt-1'
                  data-testid={DataTestIdsEnum.amountError}
                >
                  {formik.errors[FormFieldsEnum.amount]}
                </div>
              )}
            </div>
            <div className='flex flex-col'>
              <label className='block text-sm font-bold mb-2'>Fee:</label>
              <button
                type='button'
                data-testid={DataTestIdsEnum.sendFeeToggle}
                onClick={() => setIsFeeExpanded((current) => !current)}
                className='flex w-full items-center justify-between rounded border border-neutral-700 bg-neutral-900 p-2 text-sm text-neutral-100'
              >
                <FormatAmount value={feeWei} />
                <FontAwesomeIcon
                  icon={isFeeExpanded ? faChevronDown : faChevronRight}
                  className='h-3 w-3 text-neutral-500'
                />
              </button>
              {isFeeExpanded && (
                <div className='mt-2'>
                  <label
                    htmlFor={FormFieldsEnum.gasLimit}
                    className='block text-xs text-neutral-500 mb-1'
                  >
                    Gas Limit
                  </label>
                  <input
                    className={classNames(
                      'block w-full p-2 text-sm text-neutral-100 placeholder-neutral-500 border border-neutral-700 bg-neutral-900 rounded disabled:opacity-50',
                      {
                        'border-danger-600': gasLimitHasError
                      }
                    )}
                    data-testid={DataTestIdsEnum.gasLimitInput}
                    disabled={!isEgldToken}
                    id={FormFieldsEnum.gasLimit}
                    name={FormFieldsEnum.gasLimit}
                    onBlur={formik.handleBlur}
                    onChange={handleGasLimitChange}
                    placeholder='Gas limit'
                    inputMode='numeric'
                    value={formatGasLimitForDisplay(gasLimitValue)}
                  />
                  {gasLimitHasError && (
                    <div
                      className='text-danger-600 text-sm mt-1'
                      data-testid={DataTestIdsEnum.gasLimitError}
                    >
                      {formik.errors[FormFieldsEnum.gasLimit]}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className='flex flex-col'>
              <label
                htmlFor={FormFieldsEnum.data}
                className='block text-sm font-bold mb-2'
              >
                Data:
              </label>
              <textarea
                className='block w-full p-2 text-sm text-neutral-100 placeholder-neutral-500 border border-neutral-700 bg-neutral-900 rounded disabled:opacity-50'
                data-testid={DataTestIdsEnum.dataInput}
                disabled={!isEgldToken}
                id={FormFieldsEnum.data}
                name={FormFieldsEnum.data}
                onBlur={formik.handleBlur}
                onChange={handleOnDataChange}
                placeholder='Add transaction data'
                value={dataValue}
              />
            </div>
            {drwaSendNotice && (
              <div
                className={classNames('rounded border p-3 text-sm', {
                  'border-danger-600 bg-danger-50 text-danger-700':
                    isDrwaSendBlocked,
                  'border-gold/40 bg-gold/10 text-gold': !isDrwaSendBlocked
                })}
                data-testid={DataTestIdsEnum.drwaSendNotice}
              >
                {drwaSendNotice}
              </div>
            )}
          </div>
          <div className='mt-4 flex flex-col align-middle'>
            <Button
              className='mt-4 mx-auto rounded-lg bg-brand px-4 py-2 text-neutral-900'
              data-testid={DataTestIdsEnum.sendBtn}
              disabled={isDrwaSendBlocked}
              type='submit'
            >
              {selectedTicker ? `Send ${selectedTicker}` : 'Send'}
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
      )}

      {step === 'summary' && (
        <div className='flex flex-col gap-4'>
          <h2 className='text-center text-xl font-semibold text-neutral-100'>
            Transaction Summary
          </h2>
          <div className='flex flex-col gap-1 border-t border-neutral-800 pt-3'>
            <span className='text-xs text-neutral-500'>To</span>
            <span
              className='break-all text-sm text-neutral-100'
              data-testid={DataTestIdsEnum.confirmReceiver}
            >
              {isNFT ? formik.values[FormFieldsEnum.receiver] : receiverAddress}
            </span>
          </div>
          <div className='flex gap-6 border-t border-neutral-800 pt-3'>
            <div className='flex flex-col gap-1'>
              <span className='text-xs text-neutral-500'>Amount</span>
              <span
                className='text-sm text-neutral-100'
                data-testid={DataTestIdsEnum.confirmAmount}
              >
                {formik.values[FormFieldsEnum.amount]} {selectedTicker}
              </span>
            </div>
            <div className='flex flex-col gap-1'>
              <span className='text-xs text-neutral-500'>Fee</span>
              <span
                className='text-sm text-neutral-100'
                data-testid={DataTestIdsEnum.confirmFee}
              >
                <FormatAmount value={feeWei} />
              </span>
            </div>
          </div>
          <div className='flex flex-col gap-1 border-t border-neutral-800 pt-3'>
            <span className='text-xs text-neutral-500'>Data</span>
            <div
              className='break-all rounded bg-neutral-950 p-3 text-xs text-neutral-300'
              data-testid={DataTestIdsEnum.confirmData}
            >
              {dataValue || 'N/A'}
            </div>
          </div>
          <div className='mt-4 flex flex-col align-middle'>
            <Button
              className='mt-4 mx-auto rounded-lg bg-brand px-4 py-2 text-neutral-900'
              data-testid={DataTestIdsEnum.confirmBtn}
              disabled={formik.isSubmitting}
              onClick={() => formik.submitForm()}
              type='button'
            >
              Confirm
            </Button>
            <button
              className='block w-full mt-2 px-4 py-2 text-sm text-center text-neutral-400'
              data-testid={DataTestIdsEnum.sendBackBtn}
              onClick={goToDetails}
              type='button'
            >
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
