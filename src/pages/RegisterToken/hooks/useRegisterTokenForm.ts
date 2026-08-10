import { ChangeEventHandler, useEffect, useState } from 'react';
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
import { SendTypeEnum } from 'types';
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
  const [sendType, setSendType] = useState(SendTypeEnum.esdt);
  const isNFT = sendType === SendTypeEnum.nft;
  const { tokenOptions, isLoading, tokens } = useRegisterTokenOptions(sendType);

  const defaultTokenOption = tokenOptions?.[0];

  const formik = useFormik({
    initialValues: {
      [RegisterTokenFormFieldsEnum.contract]: sovereignContractAddress,
      [RegisterTokenFormFieldsEnum.token]: defaultTokenOption,
      [RegisterTokenFormFieldsEnum.type]: SendTypeEnum.esdt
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
        .required('Token is required'),
      [RegisterTokenFormFieldsEnum.type]: string().required('Type is required')
    }),
    onSubmit: async (values) => {
      const token = tokens.find((t) =>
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

  const resetForm = () => {
    formik.setFieldValue(RegisterTokenFormFieldsEnum.token, defaultTokenOption);
    formik.setFieldValue(
      RegisterTokenFormFieldsEnum.contract,
      sovereignContractAddress
    );
  };

  const handleOnSendTypeChange: (
    sendType: SendTypeEnum
  ) => ChangeEventHandler<HTMLInputElement> =
    (selectedType: SendTypeEnum) => (event) => {
      setSendType(selectedType);

      return formik.handleChange(event);
    };

  useEffect(() => {
    const formTokenValue =
      formik.values[RegisterTokenFormFieldsEnum.token]?.value;
    const selectedTokenValue = defaultTokenOption?.value;

    if (!formTokenValue && formTokenValue !== selectedTokenValue) {
      resetForm();
    }
  }, [defaultTokenOption]);

  useEffect(() => {
    formik.setFieldValue(RegisterTokenFormFieldsEnum.token, defaultTokenOption);
  }, [sendType]);

  return {
    formik,
    handleOnSendTypeChange,
    isLoading,
    isNFT,
    tokenOptions,
    transactionStatus,
    resetTransactionStatus
  };
};
