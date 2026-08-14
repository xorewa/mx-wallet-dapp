import { useState } from 'react';
import {
  faChevronDown,
  faCircleCheck
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import BigNumber from 'bignumber.js';
import classNames from 'classnames';
import { Button } from 'components/Button';
import {
  FeaturePageLayout,
  featurePageLayoutActionRowClassName,
  featurePageLayoutCancelClassName,
  featurePageLayoutCommitClassName
} from 'components/Layout/FeaturePageLayout';
import { MxLink } from 'components/MxLink';
import { TokenPickerButton } from 'components/TokenPickerButton';
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useCloseToolModal } from 'hooks';
import { addressIsValid, FormatAmount, GAS_PRICE } from 'lib/sdkDapp';
import { DECIMALS } from 'lib/sdkDappUtils';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetEconomicsQuery } from 'redux/endpoints';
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

const formatUsd = (value: number) =>
  `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

// Section B / "the invisible-input fix": every field label here carries an
// explicit color (11px mono caps, canopy-offDim) -- the old recipe was
// `block text-sm font-bold` with no color at all, which inherited UA black
// text outside the authenticated shell's own text-neutral-200 root (bug
// #1). Folding the color into one shared className structurally prevents
// that class of bug from recurring on any field added here later.
const fieldLabelClassName =
  'block font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim';
const fieldWellClassName =
  'block w-full rounded-[8px] border border-neutral-700 bg-neutral-950 font-canopyMono text-canopy-off placeholder-canopy-offDim/60';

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
  const { data: economics } = useGetEconomicsQuery();
  const [isFeeExpanded, setIsFeeExpanded] = useState(false);

  const checkFormHasError = getFormHasError(formik);
  const receiverHasError = checkFormHasError(FormFieldsEnum.receiver);
  const amountHasError = checkFormHasError(FormFieldsEnum.amount);
  const tokenHasError = checkFormHasError(FormFieldsEnum.token);
  const gasLimitHasError = checkFormHasError(FormFieldsEnum.gasLimit);

  if (transactionStatus !== 'idle') {
    return (
      <FeaturePageLayout title='Send'>
        <TransactionProcessingScreen
          status={transactionStatus}
          successMessage='Sent! Your transaction is now processing on-chain.'
          failMessage='That transaction failed. Please check your balance and try again.'
          onDone={closeToolModal}
          onTryAgain={resetTransactionStatus}
        />
      </FeaturePageLayout>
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
  const isReceiverValid =
    Boolean(receiverAddress) && addressIsValid(receiverAddress);

  // No real per-ESDT price feed exists (bug #14e) -- only the native token's
  // fiat value is ever real, so the "≈ $x" line is omitted entirely for
  // anything else rather than showing a fake or zeroed figure.
  const amountValue = Number(formik.values[FormFieldsEnum.amount]);
  const amountFiat =
    isEgldToken &&
    economics?.price &&
    Number.isFinite(amountValue) &&
    amountValue > 0
      ? amountValue * economics.price
      : null;

  return (
    <FeaturePageLayout
      title='Send'
      stepLabel={
        step === 'details' ? 'Step 1 of 2 · Details' : 'Step 2 of 2 · Summary'
      }
      progress={step === 'details' ? 0.5 : 1}
    >
      {step === 'details' && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            goToSummary();
          }}
        >
          <div className='flex flex-col gap-[18px]'>
            <div>
              <label
                htmlFor={FormFieldsEnum.receiver}
                className={classNames(fieldLabelClassName, 'mb-[7px]')}
              >
                Recipient
              </label>
              <input
                className={classNames(
                  fieldWellClassName,
                  'px-3.5 py-[11px] text-sm',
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
              {receiverHasError ? (
                <div
                  className='mt-1.5 text-sm text-danger-600'
                  data-testid={DataTestIdsEnum.receiverError}
                >
                  {formik.errors[FormFieldsEnum.receiver]}
                </div>
              ) : (
                isReceiverValid && (
                  <div className='mt-1.5 flex items-center gap-[7px] text-[13px] text-success-400'>
                    <FontAwesomeIcon
                      icon={faCircleCheck}
                      className='h-[11px] w-[11px]'
                    />
                    Valid Dharitri address
                  </div>
                )
              )}
            </div>

            <div>
              <div className='mb-[7px] flex items-baseline justify-between'>
                <label
                  htmlFor={FormFieldsEnum.amount}
                  className={fieldLabelClassName}
                >
                  Amount
                </label>
                {formik.values[FormFieldsEnum.token] && (
                  <span
                    className='text-[13px] text-canopy-offDim'
                    data-testid={DataTestIdsEnum.availableAmount}
                  >
                    Available{' '}
                    <span className='text-canopy-off'>
                      {availableAmount} {selectedTicker}
                    </span>
                  </span>
                )}
              </div>
              <div className='flex gap-2.5'>
                <div className='relative flex-1'>
                  <input
                    className={classNames(
                      fieldWellClassName,
                      'py-[11px] pl-3.5 pr-14 font-sans text-lg font-medium',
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
                    placeholder='0.00'
                    type='number'
                    value={formik.values[FormFieldsEnum.amount]}
                  />
                  {(!isNFT || canEditNftAmount) && (
                    <button
                      type='button'
                      onClick={handleMaxClick}
                      data-testid={DataTestIdsEnum.amountMaxBtn}
                      className='absolute right-[9px] top-1/2 -translate-y-1/2 rounded-full border border-canopy-lineStrong px-2.5 py-[3px] font-canopyMono text-[11px] font-medium uppercase text-brand hover:bg-canopy-bg3'
                    >
                      Max
                    </button>
                  )}
                </div>
                <TokenPickerButton
                  options={tokenOptions}
                  value={formik.values[FormFieldsEnum.token]}
                  isLoading={isLoading}
                  onChange={(option) =>
                    formik.setFieldValue(FormFieldsEnum.token, option)
                  }
                  onBlur={() =>
                    formik.setFieldTouched(FormFieldsEnum.token, true)
                  }
                />
              </div>
              {tokenHasError && (
                <div
                  className='mt-1.5 text-sm text-danger-600'
                  data-testid={DataTestIdsEnum.tokenError}
                >
                  {formik.errors[FormFieldsEnum.token]}
                </div>
              )}
              {amountHasError && (
                <div
                  className='mt-1.5 text-sm text-danger-600'
                  data-testid={DataTestIdsEnum.amountError}
                >
                  {formik.errors[FormFieldsEnum.amount]}
                </div>
              )}
              {!amountHasError && amountFiat !== null && (
                <div className='mt-1.5 text-[13px] text-canopy-offDim'>
                  ≈ {formatUsd(amountFiat)}
                </div>
              )}
            </div>

            <div className='rounded-[8px] border border-canopy-line bg-canopy-bg3'>
              <button
                type='button'
                data-testid={DataTestIdsEnum.sendFeeToggle}
                onClick={() => setIsFeeExpanded((current) => !current)}
                className='flex w-full items-center justify-between px-3.5 py-3 text-sm text-canopy-off'
              >
                <span className='flex items-center gap-2.5'>
                  <span className={fieldLabelClassName}>Network fee</span>
                  <FormatAmount value={feeWei} />
                </span>
                <span className='flex items-center gap-2.5 text-[13px] text-canopy-offDim'>
                  Advanced
                  <FontAwesomeIcon
                    icon={faChevronDown}
                    className={classNames(
                      'h-[11px] w-[11px] transition-transform',
                      {
                        'rotate-180': isFeeExpanded
                      }
                    )}
                  />
                </span>
              </button>
              {isFeeExpanded && (
                <div className='border-t border-canopy-line px-3.5 py-3.5'>
                  <label
                    htmlFor={FormFieldsEnum.gasLimit}
                    className={classNames(fieldLabelClassName, 'mb-[7px]')}
                  >
                    Gas Limit
                  </label>
                  <input
                    className={classNames(
                      fieldWellClassName,
                      'px-3.5 py-[11px] text-sm disabled:opacity-50',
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
                      className='mt-1.5 text-sm text-danger-600'
                      data-testid={DataTestIdsEnum.gasLimitError}
                    >
                      {formik.errors[FormFieldsEnum.gasLimit]}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor={FormFieldsEnum.data}
                className={classNames(fieldLabelClassName, 'mb-[7px]')}
              >
                Data
              </label>
              <textarea
                className={classNames(
                  fieldWellClassName,
                  'px-3.5 py-[11px] text-sm disabled:opacity-50'
                )}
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
                className={classNames('rounded-[8px] border p-3 text-sm', {
                  'border-danger-600 bg-danger-50 text-danger-700':
                    isDrwaSendBlocked,
                  'border-canopy-gold/40 bg-canopy-gold/10 text-canopy-gold':
                    !isDrwaSendBlocked
                })}
                data-testid={DataTestIdsEnum.drwaSendNotice}
              >
                {drwaSendNotice}
              </div>
            )}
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
              data-testid={DataTestIdsEnum.sendBtn}
              disabled={isDrwaSendBlocked}
              type='submit'
            >
              Review send
            </Button>
          </div>
        </form>
      )}

      {step === 'summary' && (
        <>
          <div className='flex flex-col gap-[18px]'>
            <div>
              <div className={classNames(fieldLabelClassName, 'mb-[7px]')}>
                To
              </div>
              <div
                className='break-all rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px] font-canopyMono text-sm text-canopy-off'
                data-testid={DataTestIdsEnum.confirmReceiver}
              >
                {isNFT
                  ? formik.values[FormFieldsEnum.receiver]
                  : receiverAddress}
              </div>
            </div>
            <div className='flex gap-6'>
              <div className='flex-1'>
                <div className={classNames(fieldLabelClassName, 'mb-[7px]')}>
                  Amount
                </div>
                <div
                  className='text-lg font-medium text-canopy-off'
                  data-testid={DataTestIdsEnum.confirmAmount}
                >
                  {formik.values[FormFieldsEnum.amount]} {selectedTicker}
                </div>
              </div>
              <div className='flex-1'>
                <div className={classNames(fieldLabelClassName, 'mb-[7px]')}>
                  Fee
                </div>
                <div
                  className='text-lg font-medium text-canopy-off'
                  data-testid={DataTestIdsEnum.confirmFee}
                >
                  <FormatAmount value={feeWei} />
                </div>
              </div>
            </div>
            <div>
              <div className={classNames(fieldLabelClassName, 'mb-[7px]')}>
                Data
              </div>
              <div
                className='break-all rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px] font-canopyMono text-xs text-canopy-offDim'
                data-testid={DataTestIdsEnum.confirmData}
              >
                {dataValue || 'N/A'}
              </div>
            </div>
          </div>

          <div className={featurePageLayoutActionRowClassName}>
            <button
              type='button'
              className={featurePageLayoutCancelClassName}
              data-testid={DataTestIdsEnum.sendBackBtn}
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
              Confirm
            </Button>
          </div>
        </>
      )}
    </FeaturePageLayout>
  );
};
