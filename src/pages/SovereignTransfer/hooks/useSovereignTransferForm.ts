import { useEffect, useMemo } from 'react';
import BigNumber from 'bignumber.js';
import { useFormik } from 'formik';
import { useSelector } from 'react-redux';
import { array, number, object, string } from 'yup';
import { useSendTransactions, useTokenOptions } from 'hooks';
import {
  addressIsValid,
  EnvironmentsEnum,
  useGetAccount,
  useGetNetworkConfig
} from 'lib/sdkDapp';
import { networkSelector } from 'redux/selectors';
import { SendTypeEnum, TokenOptionType } from 'types';
import { addressIsHrp, getSelectedTokenBalance } from 'utils';
import { getSovereignTransferTransaction } from '../helpers';
import { SovereignTransferFormFieldsEnum } from '../types';

export const useSovereignTransferForm = () => {
  const { address } = useGetAccount();
  const {
    network: { chainId }
  } = useGetNetworkConfig();

  const {
    activeNetwork: { sovereignContractAddress, hrp }
  } = useSelector(networkSelector);

  const { sendTransactions, transactionStatus, resetTransactionStatus } =
    useSendTransactions();
  const { allTokens, getTokenOptionsByType, isLoading } = useTokenOptions({
    sendType: SendTypeEnum.esdt
  });

  // Real MultiversX wallets have no separate ESDT/NFT type toggle -- a
  // single dropdown lists everything owned, same unified pattern already
  // built for Send. This used to be a per-row radio (Type: ESDT/NFT) that
  // pre-filtered the dropdown to one kind at a time; isNFT now comes from
  // the selected token option itself (TokenOptionType.isNFT) instead of a
  // separately-tracked form field.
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

  const defaultToken = {
    [SovereignTransferFormFieldsEnum.amount]: '',
    [SovereignTransferFormFieldsEnum.token]: tokenOptions?.[0]
  };

  const formik = useFormik({
    initialValues: {
      [SovereignTransferFormFieldsEnum.contract]: sovereignContractAddress,
      [SovereignTransferFormFieldsEnum.receiver]: '',
      [SovereignTransferFormFieldsEnum.token]: '',
      [SovereignTransferFormFieldsEnum.tokens]: [defaultToken]
    },
    validationSchema: object({
      [SovereignTransferFormFieldsEnum.receiver]: string()
        .test(
          'addressIsValid',
          'Address is invalid',
          (value) => !value || addressIsValid(value) || addressIsHrp(value, hrp)
        )
        .required('Receiver is required'),
      [SovereignTransferFormFieldsEnum.contract]: string()
        .test(
          'addressIsValid',
          'Contract is invalid',
          (value) => !value || addressIsValid(value) || addressIsHrp(value, hrp)
        )
        .required('Contract is required'),
      [SovereignTransferFormFieldsEnum.tokens]: array().of(
        object().shape({
          [SovereignTransferFormFieldsEnum.amount]: number()
            .required('Amount is required')
            .min(0, 'Amount must be greater than or equal to 0')
            .test(
              'insufficientBalance',
              'Insufficient balance',
              function (value) {
                if (
                  !value ||
                  !formik.values[SovereignTransferFormFieldsEnum.tokens]?.length
                ) {
                  return true;
                }

                // Find current token
                const selectedToken = this.parent;
                const tokenOption = selectedToken[
                  SovereignTransferFormFieldsEnum.token
                ] as TokenOptionType | undefined;

                const selectedTokenBalance = getSelectedTokenBalance({
                  isNFT: Boolean(tokenOption?.isNFT),
                  selectedToken: tokenOption?.value,
                  tokens: allTokens,
                  addCommas: false
                });

                return new BigNumber(
                  selectedTokenBalance
                ).isGreaterThanOrEqualTo(new BigNumber(value));
              }
            ),
          [SovereignTransferFormFieldsEnum.token]: object()
            .nullable()
            .required('Token is required')
        })
      )
    }),
    onSubmit: async (values) => {
      const transaction = await getSovereignTransferTransaction({
        address,
        chainId: chainId as EnvironmentsEnum,
        tokens: allTokens,
        values
      });

      await sendTransactions([transaction]);
    }
  });

  // Only reset the form once the transaction is confirmed on-chain — resetting
  // unconditionally right after sendTransactions() hid both success (no
  // confirmation shown) and failure (form silently cleared as if it worked).
  useEffect(() => {
    if (transactionStatus === 'success') {
      formik.resetForm();
    }
  }, [transactionStatus]);

  const getSelectedToken = (selectedToken: string) =>
    allTokens?.find((token) => token.identifier === selectedToken);

  const getTokenAvailableAmount = (
    token?: TokenOptionType,
    options?: { addCommas?: boolean }
  ) =>
    getSelectedTokenBalance({
      isNFT: Boolean(token?.isNFT),
      selectedToken: token?.value,
      tokens: allTokens,
      addCommas: options?.addCommas ?? true
    });

  const handleAddToken = () => {
    const formTokens = formik.values[SovereignTransferFormFieldsEnum.tokens];
    formTokens.push(defaultToken);
    formik.setFieldValue(SovereignTransferFormFieldsEnum.tokens, formTokens);
  };

  const handleRemoveToken = (index: number) => () => {
    const formTokens = formik.values[SovereignTransferFormFieldsEnum.tokens];
    formTokens.splice(index, 1);
    formik.setFieldValue(SovereignTransferFormFieldsEnum.tokens, formTokens);
  };

  // Math, not display -- needs the raw (comma-free) balance. BigNumber()
  // silently returns NaN for a comma-containing string, which broke this
  // check (and the equivalent insufficientBalance validation above) for
  // any balance over 999.
  const getCanEditNftAmount = (token?: TokenOptionType) => {
    const rawAvailableAmount = getTokenAvailableAmount(token, {
      addCommas: false
    });

    return new BigNumber(rawAvailableAmount).isGreaterThan(1);
  };

  return {
    formik,
    getCanEditNftAmount,
    getSelectedToken,
    getTokenAvailableAmount,
    handleAddToken,
    handleRemoveToken,
    isLoading,
    tokenOptions,
    transactionStatus,
    resetTransactionStatus
  };
};
