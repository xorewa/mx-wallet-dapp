import { useState } from 'react';
import {
  faCircleInfo,
  faChevronDown,
  faPlus,
  faXmark
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import {
  FeaturePageLayout,
  featurePageLayoutActionRowClassName,
  featurePageLayoutCancelClassName,
  featurePageLayoutCommitClassName
} from 'components/Layout/FeaturePageLayout';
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

const fieldLabelClassName =
  'mb-[7px] block font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim';
const fieldWellClassName =
  'block w-full rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px] font-canopyMono text-sm text-canopy-off placeholder-canopy-offDim/60';

// Local per-row token picker -- the same "real button with an avatar"
// pattern Section B built for Send's TokenPickerButton. Duplicated rather
// than imported: SendForm's version is scoped to a single token per form,
// this one lives inside a per-row map and needs its own open/close state
// per row. Worth extracting to a shared primitive next time a third
// consumer needs it, not speculatively now.
const RowTokenPicker = ({
  options,
  value,
  isLoading,
  onChange,
  onBlur
}: {
  options: TokenOptionType[];
  value?: TokenOptionType;
  isLoading?: boolean;
  onChange: (option: TokenOptionType) => void;
  onBlur: () => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className='relative shrink-0'>
      <button
        type='button'
        disabled={isLoading}
        onClick={() => setIsOpen((current) => !current)}
        onBlur={() => setTimeout(onBlur, 0)}
        className='flex items-center gap-2.5 rounded-full bg-canopy-bg2 py-1 pl-1 pr-2.5 text-sm font-medium text-canopy-off disabled:cursor-not-allowed disabled:opacity-50'
        aria-haspopup='listbox'
        aria-expanded={isOpen}
      >
        <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-canopy-bg3 text-[11px] font-medium text-canopy-offDim'>
          {value?.label?.charAt(0) ?? '?'}
        </span>
        <span className='truncate'>
          {isLoading ? 'Loading…' : value?.label ?? 'Select'}
        </span>
        <FontAwesomeIcon
          icon={faChevronDown}
          className='h-2.5 w-2.5 shrink-0 text-canopy-offDim'
        />
      </button>
      {isOpen && (
        <div
          role='listbox'
          className='absolute right-0 top-full z-10 mt-1.5 max-h-56 w-48 overflow-y-auto rounded-[8px] border border-canopy-lineStrong bg-canopy-bg3 py-1 shadow-lg'
        >
          {options.map((option) => (
            <button
              key={option.value}
              type='button'
              role='option'
              aria-selected={option.value === value?.value}
              data-testid={option.value}
              onMouseDown={(event) => {
                event.preventDefault();
                onChange(option);
                setIsOpen(false);
              }}
              className='flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-canopy-off hover:bg-canopy-bg2'
            >
              <span className='flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-canopy-bg2 text-[11px] font-medium text-canopy-offDim'>
                {option.label.charAt(0)}
              </span>
              <span className='truncate'>{option.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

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
  const receiverHasError = checkFormHasError(
    SovereignTransferFormFieldsEnum.receiver
  );

  if (transactionStatus !== 'idle') {
    return (
      <FeaturePageLayout title='Sovereign Transfer'>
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

  const tokens = formik.values[SovereignTransferFormFieldsEnum.tokens];

  return (
    <FeaturePageLayout
      title='Sovereign Transfer'
      stepLabel='Move assets to another chain'
    >
      <form onSubmit={formik.handleSubmit}>
        <div className='flex flex-col gap-[18px]'>
          <div>
            <label
              htmlFor={SovereignTransferFormFieldsEnum.contract}
              className={fieldLabelClassName}
            >
              Transfer contract
            </label>
            <input
              className={classNames(fieldWellClassName, {
                'border-danger-600': contractHasError
              })}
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
                className='mt-1.5 text-sm text-danger-600'
                data-testid={DataTestIdsEnum.contractError}
              >
                {formik.errors[SovereignTransferFormFieldsEnum.contract]}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor={SovereignTransferFormFieldsEnum.receiver}
              className={fieldLabelClassName}
            >
              Recipient on the other chain
            </label>
            <input
              className={classNames(fieldWellClassName, {
                'border-danger-600': receiverHasError
              })}
              data-testid={DataTestIdsEnum.receiverInput}
              id={SovereignTransferFormFieldsEnum.receiver}
              name={SovereignTransferFormFieldsEnum.receiver}
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              placeholder='Paste the destination address'
              value={formik.values[SovereignTransferFormFieldsEnum.receiver]}
            />
            {receiverHasError && (
              <div
                className='mt-1.5 text-sm text-danger-600'
                data-testid={DataTestIdsEnum.receiverError}
              >
                {formik.errors[SovereignTransferFormFieldsEnum.receiver]}
              </div>
            )}
          </div>

          <div>
            <label className={fieldLabelClassName}>Assets to send</label>
            <div className='flex flex-col gap-2'>
              {tokens.map((token, index) => {
                const amountFieldName = `${SovereignTransferFormFieldsEnum.tokens}[${index}].${SovereignTransferFormFieldsEnum.amount}`;
                const tokenFieldName = `${SovereignTransferFormFieldsEnum.tokens}[${index}].${SovereignTransferFormFieldsEnum.token}`;

                const selectedTokenOption =
                  token[SovereignTransferFormFieldsEnum.token];
                const isNFT = Boolean(selectedTokenOption?.isNFT);
                const tokenTouched =
                  formik.touched[SovereignTransferFormFieldsEnum.tokens]?.[
                    index
                  ];
                const tokenError = formik.errors[
                  SovereignTransferFormFieldsEnum.tokens
                ]?.[index] as unknown as SovereignTransferTokenType;

                const availableAmount =
                  getTokenAvailableAmount(selectedTokenOption);
                const rawAvailableAmount = getTokenAvailableAmount(
                  selectedTokenOption,
                  { addCommas: false }
                );
                const canEditNftAmount =
                  getCanEditNftAmount(selectedTokenOption);

                const handleTokenChange = (option: TokenOptionType) => {
                  formik.setFieldValue(tokenFieldName, option);
                  formik.setFieldValue(amountFieldName, option.isNFT ? 1 : 0);
                };
                const handleMaxClick = () => {
                  formik.setFieldValue(amountFieldName, rawAvailableAmount);
                };
                const hasAmountError =
                  tokenTouched?.amount && tokenError?.amount;
                const hasTokenError =
                  tokenTouched?.[SovereignTransferFormFieldsEnum.token] &&
                  tokenError?.[SovereignTransferFormFieldsEnum.token];

                return (
                  <div key={index} className='flex flex-col gap-1.5'>
                    <div className='flex flex-col gap-2 rounded-[8px] border border-canopy-line bg-canopy-bg3 p-2.5'>
                      <div className='flex items-center gap-2.5'>
                        <RowTokenPicker
                          options={tokenOptions}
                          value={selectedTokenOption}
                          isLoading={isLoading}
                          onChange={handleTokenChange}
                          onBlur={() =>
                            formik.setFieldTouched(tokenFieldName, true)
                          }
                        />
                        <div className='min-w-0 flex-1'>
                          <div className='truncate text-sm font-medium text-canopy-off'>
                            {selectedTokenOption?.label ?? 'Select'}
                          </div>
                          {/* Full precision, on its own row -- squeezed onto
                              the same line as the amount input and Max
                              button (previous layout), this clipped for any
                              real balance longer than a few digits. */}
                          <div
                            className='truncate text-xs text-canopy-offDim'
                            title={`Available ${rawAvailableAmount}`}
                          >
                            Available {availableAmount}
                          </div>
                        </div>
                        {index > 0 && (
                          <button
                            type='button'
                            aria-label={`Remove ${
                              selectedTokenOption?.label ?? 'asset'
                            }`}
                            onClick={handleRemoveToken(index)}
                            data-testid={`${DataTestIdsEnum.removeTokenBtn}${index}`}
                            className='flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-canopy-offDim hover:bg-canopy-bg2'
                          >
                            <FontAwesomeIcon
                              icon={faXmark}
                              className='h-3 w-3'
                            />
                          </button>
                        )}
                      </div>
                      <div className='flex items-center gap-2'>
                        <input
                          className={classNames(
                            'min-w-0 flex-1 rounded-[8px] border bg-neutral-950 px-3 py-2 text-right font-canopyMono text-sm text-canopy-off',
                            hasAmountError
                              ? 'border-danger-600'
                              : 'border-neutral-700'
                          )}
                          disabled={isNFT && !canEditNftAmount}
                          data-testid={`${DataTestIdsEnum.amountInput}${index}`}
                          id={amountFieldName}
                          name={amountFieldName}
                          onBlur={formik.handleBlur}
                          onChange={formik.handleChange}
                          placeholder='0'
                          title={String(
                            token[SovereignTransferFormFieldsEnum.amount]
                          )}
                          type='number'
                          value={token[SovereignTransferFormFieldsEnum.amount]}
                        />
                        {(!isNFT || canEditNftAmount) && (
                          <button
                            type='button'
                            onClick={handleMaxClick}
                            data-testid={`${DataTestIdsEnum.amountMaxBtn}${index}`}
                            className='shrink-0 rounded-full border border-canopy-lineStrong px-2.5 py-1 font-canopyMono text-[10px] font-medium uppercase text-brand hover:bg-canopy-bg2'
                          >
                            Max
                          </button>
                        )}
                      </div>
                    </div>
                    {hasAmountError && (
                      <div
                        className='text-sm text-danger-600'
                        data-testid={`${DataTestIdsEnum.amountError}${index}`}
                      >
                        {tokenError?.amount}
                      </div>
                    )}
                    {hasTokenError && (
                      <div
                        className='text-sm text-danger-600'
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
                );
              })}
            </div>
            <button
              type='button'
              onClick={handleAddToken}
              data-testid={DataTestIdsEnum.addTokenBtn}
              className='mt-2 flex w-full items-center justify-center gap-2 rounded-[8px] border border-dashed border-canopy-lineStrong py-2.5 text-[13.5px] font-medium text-canopy-offDim hover:border-canopy-forest hover:text-canopy-off'
            >
              <FontAwesomeIcon icon={faPlus} className='h-[11px] w-[11px]' />
              Add another asset
            </button>
          </div>

          <div className='flex gap-[11px] rounded-[8px] border border-canopy-gold/30 bg-[#191709] p-3.5 text-sm leading-[1.55] text-canopy-off'>
            <FontAwesomeIcon
              icon={faCircleInfo}
              className='mt-0.5 h-[11px] w-[11px] shrink-0 text-canopy-gold'
            />
            <span>
              Bridged assets arrive as wrapped equivalents on the destination
              chain. Confirm the destination supports this token before sending.
            </span>
          </div>
        </div>

        <div className={`mt-[18px] ${featurePageLayoutActionRowClassName}`}>
          <MxLink
            className={featurePageLayoutCancelClassName}
            data-testid={DataTestIdsEnum.cancelBtn}
            to={RouteNamesEnum.dashboard}
          >
            Cancel
          </MxLink>
          <button
            type='submit'
            data-testid={DataTestIdsEnum.sendBtn}
            className={featurePageLayoutCommitClassName}
          >
            Send transfer
          </button>
        </div>
      </form>
    </FeaturePageLayout>
  );
};
