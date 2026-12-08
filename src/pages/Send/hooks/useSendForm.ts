import { ChangeEventHandler, useEffect, useMemo, useState } from 'react';
import BigNumber from 'bignumber.js';
import { useFormik } from 'formik';
import { useSearchParams } from 'react-router-dom';
import { number, object, string } from 'yup';
import { useDrwaTokenCheck, useSendTransactions, useTokenOptions } from 'hooks';
import {
  getEgldLabel,
  useGetAccountInfo,
  useGetNetworkConfig,
  addressIsValid,
  GAS_LIMIT,
  GAS_PRICE
} from 'lib/sdkDapp';
import {
  prepareTransaction,
  computeNftDataField,
  computeTokenDataField,
  calculateNftGasLimit,
  calculateGasLimit,
  PartialNftType
} from 'lib/sdkDappForm';
import { DECIMALS } from 'lib/sdkDappUtils';
import { SearchParamsEnum } from 'localConstants';
import { DrwaTokenPolicyType, SendTypeEnum, TokenOptionType } from 'types';
import { getSelectedTokenBalance } from 'utils';
import { getDrwaSendState } from '../helpers/getDrwaSendState';
import { FormFieldsEnum } from '../types';

const getDrwaPolicyFromToken = (
  token: unknown
): DrwaTokenPolicyType | undefined => {
  if (!token || typeof token !== 'object' || !('drwa' in token)) {
    return undefined;
  }

  return (token as { drwa?: DrwaTokenPolicyType }).drwa;
};

export type SendWizardStepType = 'details' | 'summary';

export const useSendForm = () => {
  const { address, account } = useGetAccountInfo();
  const {
    network: { chainId }
  } = useGetNetworkConfig();
  const { sendTransactions, transactionStatus, resetTransactionStatus } =
    useSendTransactions();
  const [searchParams, setSearchParams] = useSearchParams();
  const tokenIdParam = searchParams.get(SearchParamsEnum.tokenId);
  const [step, setStep] = useState<SendWizardStepType>('details');

  const egldLabel = getEgldLabel();
  // Real MultiversX wallets have no separate ESDT/NFT type toggle -- a single
  // token selector lists everything the account owns, and which kind of
  // asset is selected is a property of the chosen option, not a pre-set UI
  // mode. `getTokenOptionsByType`/`allTokens` are called for BOTH types here
  // and merged -- this doesn't change useTokenOptions itself (still used
  // elsewhere, e.g. SovereignTransfer, with its own single-type list), only
  // how Send composes it.
  const { getTokenOptionsByType, allTokens, isLoading } = useTokenOptions({
    sendType: SendTypeEnum.esdt
  });

  const tokenOptions: TokenOptionType[] = useMemo(
    () => [
      ...getTokenOptionsByType(SendTypeEnum.esdt).map((option) => ({
        ...option,
        isNFT: false
      })),
      ...getTokenOptionsByType(SendTypeEnum.nft).map((option) => ({
        ...option,
        isNFT: true
      }))
    ],
    [allTokens]
  );

  const defaultTokenOption = tokenIdParam
    ? tokenOptions?.find((option) => option.value === tokenIdParam)
    : tokenOptions?.[0];

  const formik = useFormik({
    initialValues: {
      [FormFieldsEnum.amount]: '',
      [FormFieldsEnum.data]: '',
      [FormFieldsEnum.gasLimit]: GAS_LIMIT,
      [FormFieldsEnum.receiver]: '',
      [FormFieldsEnum.token]: defaultTokenOption
    },
    validationSchema: object({
      [FormFieldsEnum.receiver]: string()
        .test(
          'addressIsValid',
          'Address is invalid',
          (value) => !value || addressIsValid(value)
        )
        .test(
          'differentSender',
          'Receiver should be different than current account',
          // Regular function (not arrow) so `this.parent` resolves to the
          // sibling fields of this same validationSchema object -- reading
          // formik.values here instead would close over `formik` before
          // useFormik() has returned it (a genuine circular reference, since
          // isNFT now comes from the selected token in form state rather
          // than a separate pre-formik `sendType` variable).
          function (value) {
            const token = this.parent[FormFieldsEnum.token] as
              | TokenOptionType
              | undefined;
            return !value || !token?.isNFT || value !== address;
          }
        )
        .required('Receiver is required'),
      [FormFieldsEnum.amount]: number()
        .required('Amount is required')
        .min(0, 'Amount must be greater than or equal to 0')
        .test('insufficientBalance', 'Insufficient balance', function (value) {
          const selectedTokenOption = this.parent[FormFieldsEnum.token] as
            | TokenOptionType
            | undefined;

          if (!value || !selectedTokenOption) {
            return true;
          }

          const selectedTokenBalance = getSelectedTokenBalance({
            isNFT: Boolean(selectedTokenOption?.isNFT),
            selectedToken: selectedTokenOption?.value,
            tokens: allTokens,
            addCommas: false
          });

          return new BigNumber(selectedTokenBalance).isGreaterThanOrEqualTo(
            new BigNumber(value)
          );
        }),
      [FormFieldsEnum.gasLimit]: number()
        .required('Gas limit is required')
        .positive('Gas limit must be a positive number'),
      [FormFieldsEnum.token]: object().nullable().required('Token is required')
    }),
    onSubmit: async (values) => {
      const isNFT = Boolean(values[FormFieldsEnum.token]?.isNFT);
      const submittedToken = allTokens?.find(
        (token) => token.identifier === values[FormFieldsEnum.token]?.value
      );
      const submittedDrwaPolicy = getDrwaPolicyFromToken(submittedToken);
      const { isBlocked } = getDrwaSendState({
        isDrwaToken: Boolean(submittedDrwaPolicy?.regulated),
        drwaPolicy: submittedDrwaPolicy
      });

      if (isBlocked) {
        return;
      }

      const isEgldSend = values[FormFieldsEnum.token]?.value === egldLabel;

      const transaction = prepareTransaction({
        amount: isEgldSend ? String(values.amount) : '0',
        balance: account.balance,
        chainId,
        data: values[FormFieldsEnum.data].trim(),
        gasLimit: String(values[FormFieldsEnum.gasLimit]),
        gasPrice: String(GAS_PRICE),
        nonce: account.nonce,
        receiver: isNFT ? address : values.receiver,
        sender: address
      });

      await sendTransactions([transaction]);
    }
  });

  const isNFT = Boolean(formik.values[FormFieldsEnum.token]?.isNFT);

  // Only reset the form once the transaction is confirmed on-chain — resetting
  // unconditionally right after sendTransactions() hid both success (no
  // confirmation shown) and failure (form silently cleared as if it worked).
  useEffect(() => {
    if (transactionStatus === 'success') {
      formik.resetForm();
      setStep('details');
    }
  }, [transactionStatus]);

  const selectedToken = allTokens?.find(
    (token) => token.identifier === formik.values[FormFieldsEnum.token]?.value
  );
  const selectedDrwaToken = { drwa: getDrwaPolicyFromToken(selectedToken) };
  const { isDrwaToken, drwaPolicy } = useDrwaTokenCheck(selectedDrwaToken);
  const { notice: drwaSendNotice, isBlocked: isDrwaSendBlocked } =
    getDrwaSendState({
      isDrwaToken,
      drwaPolicy
    });

  const isEgldToken = selectedToken?.identifier === egldLabel;
  const availableAmount = getSelectedTokenBalance({
    isNFT,
    selectedToken: formik.values[FormFieldsEnum.token]?.value,
    tokens: allTokens
  });

  // Math, not display -- needs the raw (comma-free) balance, same reasoning
  // as the insufficientBalance validation test above.
  const rawAvailableAmount = getSelectedTokenBalance({
    isNFT,
    selectedToken: formik.values[FormFieldsEnum.token]?.value,
    tokens: allTokens,
    addCommas: false
  });
  const canEditNftAmount = new BigNumber(rawAvailableAmount).isGreaterThan(1);

  const resetFormAndGetBalance = () => {
    const balance = defaultTokenOption
      ? getSelectedTokenBalance({
          isNFT: Boolean(defaultTokenOption.isNFT),
          selectedToken: defaultTokenOption.value,
          tokens: allTokens
        })
      : '';

    formik.setFieldValue(FormFieldsEnum.data, '');
    formik.setFieldValue(FormFieldsEnum.token, defaultTokenOption);
    formik.setFieldValue(
      FormFieldsEnum.amount,
      defaultTokenOption?.isNFT ? balance : '0'
    );
    formik.setFieldValue(FormFieldsEnum.gasLimit, GAS_LIMIT);

    return balance;
  };

  const handleTokenChange = (option: TokenOptionType) => {
    // Non-fungible assets have a disabled quantity field when only one is
    // owned. Initialize it on selection as well as on direct URL entry.
    // Preserve the existing quantity for ordinary fungible selections.
    const amount = option.isNFT
      ? getSelectedTokenBalance({
          isNFT: true,
          selectedToken: option.value,
          tokens: allTokens,
          addCommas: false
        })
      : formik.values[FormFieldsEnum.amount];

    return formik.setValues({
      ...formik.values,
      [FormFieldsEnum.token]: option,
      [FormFieldsEnum.amount]: amount
    });
  };

  const handleOnDataChange: ChangeEventHandler<HTMLTextAreaElement> = (
    event
  ) => {
    if (!isEgldToken) {
      return;
    }

    const gasLimit = calculateGasLimit({
      data: event.target.value
    });

    formik.setFieldValue(FormFieldsEnum.gasLimit, gasLimit);

    return formik.handleChange(event);
  };

  useEffect(() => {
    const formTokenValue = formik.values[FormFieldsEnum.token]?.value;
    const selectedTokenValue = defaultTokenOption?.value;

    if (!formTokenValue && formTokenValue !== selectedTokenValue) {
      formik.setFieldValue(FormFieldsEnum.token, defaultTokenOption);
      resetFormAndGetBalance();
      setSearchParams();
    }
  }, [defaultTokenOption, tokenIdParam]);

  const calculateDataFieldAndGasLimit = () => {
    if (!selectedToken) {
      formik.setFieldValue(FormFieldsEnum.data, '');
      formik.setFieldValue(FormFieldsEnum.gasLimit, GAS_LIMIT);
      return;
    }

    let data = formik.values[FormFieldsEnum.data];
    let gasLimit = calculateGasLimit({ data });

    if (isNFT) {
      data = computeNftDataField({
        nft: selectedToken as PartialNftType,
        amount: formik.values[FormFieldsEnum.amount],
        receiver: formik.values[FormFieldsEnum.receiver],
        errors: false
      });

      gasLimit = calculateNftGasLimit(data);
    } else if (!isEgldToken) {
      data = computeTokenDataField({
        tokenId: selectedToken.identifier,
        amount: formik.values[FormFieldsEnum.amount],
        decimals: selectedToken?.decimals ?? DECIMALS
      });

      gasLimit = calculateNftGasLimit(data);
    }

    formik.setFieldValue(FormFieldsEnum.data, data);
    formik.setFieldValue(FormFieldsEnum.gasLimit, gasLimit);
  };

  useEffect(() => {
    calculateDataFieldAndGasLimit();
  }, [
    formik.values[FormFieldsEnum.amount],
    formik.values[FormFieldsEnum.receiver],
    formik.values[FormFieldsEnum.token]
  ]);

  // Step transitions are explicit button clicks, never native form
  // submission -- this is what lets step 1's Continue button validate and
  // advance without triggering formik's onSubmit (the real broadcast),
  // which only fires from step 2's Confirm button.
  const goToSummary = async () => {
    const errors = await formik.validateForm();
    formik.setTouched({
      [FormFieldsEnum.receiver]: true,
      [FormFieldsEnum.amount]: true,
      [FormFieldsEnum.token]: true,
      [FormFieldsEnum.gasLimit]: true
    });

    if (Object.keys(errors).length === 0 && !isDrwaSendBlocked) {
      setStep('summary');
    }
  };

  const goToDetails = () => setStep('details');

  return {
    availableAmount,
    rawAvailableAmount,
    canEditNftAmount,
    formik,
    goToDetails,
    goToSummary,
    handleOnDataChange,
    handleTokenChange,
    drwaSendNotice,
    isDrwaSendBlocked,
    isEgldToken,
    isLoading,
    isNFT,
    step,
    tokenOptions,
    transactionStatus,
    resetTransactionStatus
  };
};
