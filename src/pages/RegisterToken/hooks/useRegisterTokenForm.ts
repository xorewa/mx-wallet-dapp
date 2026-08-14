import { useEffect } from 'react';
import { useFormik } from 'formik';
import { useSelector } from 'react-redux';

import { object, string } from 'yup';
import { useSendTransactions } from 'hooks';
import {
  releaseNonce,
  reserveNonce
} from 'hooks/useSendTransactions/helpers/nonceSequencer';
import {
  useGetAccountInfo,
  useGetNetworkConfig
} from 'lib/sdkDapp/sdkDapp.hooks';
import { addressIsValid } from 'lib/sdkDapp/sdkDapp.utils';
import { networkSelector } from 'redux/selectors';
import { addressIsHrp } from 'utils';
import { useRegisterTokenOptions } from './useRegisterTokenOptions';
import { getRegisterTokenTransaction } from '../helpers';
import { RegisterTokenFormFieldsEnum } from '../types';

export const useRegisterTokenForm = () => {
  const { account } = useGetAccountInfo();
  const {
    activeNetwork: { hrp, sovereignContractAddress, apiAddress }
  } = useSelector(networkSelector);

  const {
    network: { chainId }
  } = useGetNetworkConfig();
  const { sendTransactions, transactionStatus, resetTransactionStatus } =
    useSendTransactions({ skipAddNonce: true });
  // No sendType/isNFT toggle -- the picker is a single merged list of
  // everything this account holds (tokens and collections alike), so which
  // kind of asset was picked is a property of the selection, not a
  // separately tracked UI mode (matches Send's own unified picker).
  const { allTokens, tokenOptions, isLoading } = useRegisterTokenOptions();

  const defaultTokenOption = tokenOptions?.[0];

  const formik = useFormik({
    initialValues: {
      [RegisterTokenFormFieldsEnum.contract]: sovereignContractAddress,
      [RegisterTokenFormFieldsEnum.token]: defaultTokenOption
    },
    validationSchema: object({
      [RegisterTokenFormFieldsEnum.contract]: string()
        .test(
          'addressIsValid',
          'Address is invalid',
          (value) => !value || addressIsValid(value) || addressIsHrp(value, hrp)
        )
        .required('Contract is required'),
      [RegisterTokenFormFieldsEnum.token]: object()
        .nullable()
        .required('Token is required')
    }),
    onSubmit: async (values) => {
      const token = allTokens.find((t) =>
        'identifier' in t
          ? t.identifier === values.token.value
          : t.ticker === values.token.value
      );

      if (!token) {
        return;
      }

      const transaction = await getRegisterTokenTransaction({
        address: account.address,
        chainId,
        values,
        token
      });

      // See nonceSequencer's own comment: accountSelector(getState()) /
      // useGetAccountInfo() both read sdk-dapp's internal store, which is
      // subject to the same nonce-pollution described there. This form opts
      // out of useSendTransactions' own nonce handling (skipAddNonce: true)
      // because it needs .nonce set before building/sending, so it reserves
      // through the same shared sequencer directly -- this keeps it
      // correctly serialized against every other feature's sends too, not
      // just protected from stale/polluted values. A failed reservation
      // (real chain nonce unverifiable) must surface as a failed send, not
      // silently fall back to a guessed value.
      let realNonce: number;
      try {
        realNonce = await reserveNonce({
          apiAddress,
          address: account.address
        });
      } catch (error) {
        console.error('Could not reserve a verified nonce', error);
        return;
      }
      transaction.nonce = BigInt(realNonce);

      const sessionId = await sendTransactions([transaction]);
      if (!sessionId) {
        releaseNonce({
          apiAddress,
          address: account.address,
          nonce: realNonce
        });
      }
    }
  });

  useEffect(() => {
    const formTokenValue =
      formik.values[RegisterTokenFormFieldsEnum.token]?.value;
    const selectedTokenValue = defaultTokenOption?.value;

    if (!formTokenValue && formTokenValue !== selectedTokenValue) {
      formik.setFieldValue(
        RegisterTokenFormFieldsEnum.token,
        defaultTokenOption
      );
      formik.setFieldValue(
        RegisterTokenFormFieldsEnum.contract,
        sovereignContractAddress
      );
    }
  }, [defaultTokenOption]);

  return {
    formik,
    isLoading,
    tokenOptions,
    transactionStatus,
    resetTransactionStatus
  };
};
