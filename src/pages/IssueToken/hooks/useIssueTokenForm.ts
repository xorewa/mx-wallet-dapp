import { useEffect } from 'react';
import { useFormik } from 'formik';
import { useSelector } from 'react-redux';
import { boolean, object, string } from 'yup';
import { useSendTransactions } from 'hooks';
import {
  Address,
  TokenManagementTransactionsFactory,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import { useGetAccount, useGetNetworkConfig } from 'lib/sdkDapp/sdkDapp.hooks';
import { maxDecimals } from 'lib/sdkDapp/sdkDapp.utils';
import { stringIsFloat, parseAmount } from 'lib/sdkDappUtils/sdkDappUtils';
import { DECIMALS } from 'lib/sdkDappUtils/sdkDappUtils.constants';
import { networkSelector } from 'redux/selectors';

import { getIssueTokenAssetClassificationState } from '../helpers/getIssueTokenAssetClassificationState';
import { AssetClassificationEnum, IssueTokenFieldsEnum } from '../types';

export const useIssueTokenForm = () => {
  const { address } = useGetAccount();
  const { sendTransactions, transactionStatus, resetTransactionStatus } =
    useSendTransactions();
  const { activeNetwork } = useSelector(networkSelector);

  const {
    network: { chainId }
  } = useGetNetworkConfig();

  const factory = new TokenManagementTransactionsFactory({
    config: new TransactionsFactoryConfig({ chainID: chainId })
  });

  const formik = useFormik({
    initialValues: {
      [IssueTokenFieldsEnum.tokenName]: '',
      [IssueTokenFieldsEnum.tokenTicker]: '',
      [IssueTokenFieldsEnum.numDecimals]: 18,
      [IssueTokenFieldsEnum.mintedValue]: '',
      [IssueTokenFieldsEnum.canFreeze]: true,
      [IssueTokenFieldsEnum.canWipe]: true,
      [IssueTokenFieldsEnum.canPause]: true,
      [IssueTokenFieldsEnum.canChangeOwner]: true,
      [IssueTokenFieldsEnum.canUpgrade]: true,
      [IssueTokenFieldsEnum.canAddSpecialRoles]: true,
      [IssueTokenFieldsEnum.regulatedAsset]: false,
      [IssueTokenFieldsEnum.assetClassification]: AssetClassificationEnum.rwa,
      [IssueTokenFieldsEnum.auditorAddress]: '',
      [IssueTokenFieldsEnum.basketDescription]: '',
      [IssueTokenFieldsEnum.mrvEvidenceUri]: ''
    },
    validationSchema: object().shape({
      tokenName: string()
        .required('Required')
        .matches(/^[a-zA-Z0-9]*$/, 'Alphanumeric characters only')
        .test(
          'validLength',
          'Must be between 3 - 50 characters long',
          (value) => Boolean(value && value.length >= 3 && value.length <= 50)
        ),
      tokenTicker: string()
        .matches(/^[A-Z0-9]*$/, 'Alphanumeric uppercase characters only')
        .required('Required')
        .test(
          'validLength',
          'Must be between 3 - 10 characters long',
          (value) => Boolean(value && value.length >= 3 && value.length <= 10)
        ),
      numDecimals: string()
        .matches(/^[0-9]*$/, 'Invalid number')
        .required('Required')
        .test('validLength', `Must be between 0 - ${DECIMALS}`, (value) =>
          Boolean(value && parseInt(value) >= 0 && parseInt(value) <= DECIMALS)
        ),
      mintedValue: string()
        .required('Required')
        .test('decimals', `Maximum ${DECIMALS} decimals allowed`, (value) =>
          maxDecimals(String(value))
        )
        .test('isValidNumber', 'Invalid number', (value) =>
          Boolean(value && stringIsFloat(value))
        ),
      canFreeze: boolean(),
      canWipe: boolean(),
      canPause: boolean(),
      canChangeOwner: boolean(),
      canUpgrade: boolean(),
      canAddSpecialRoles: boolean(),
      regulatedAsset: boolean(),
      assetClassification: string().required('Required'),
      auditorAddress: string(),
      basketDescription: string().when(
        ['regulatedAsset', 'assetClassification'],
        {
          is: (
            regulatedAsset: boolean,
            classification: AssetClassificationEnum
          ) =>
            regulatedAsset && classification === AssetClassificationEnum.basket,
          then: (schema) => schema.required('Required'),
          otherwise: (schema) => schema
        }
      ),
      mrvEvidenceUri: string().when(['regulatedAsset', 'assetClassification'], {
        is: (
          regulatedAsset: boolean,
          classification: AssetClassificationEnum
        ) => regulatedAsset && classification === AssetClassificationEnum.mrv,
        then: (schema) => schema.required('Required'),
        otherwise: (schema) => schema
      })
    }),
    onSubmit: async (values) => {
      const selectedClassificationState = getIssueTokenAssetClassificationState(
        {
          regulatedAsset: values.regulatedAsset,
          assetClassification: values.assetClassification,
          hasDrwaRegistry: Boolean(activeNetwork.drwaRegistryAddress),
          hasMrvRegistry: Boolean(activeNetwork.mrvRegistryAddress)
        }
      );

      if (!selectedClassificationState.isRegistrySupported) {
        return;
      }

      const transaction = await factory.createTransactionForIssuingFungible(
        new Address(address),
        {
          tokenName: values.tokenName,
          tokenTicker: values.tokenTicker.toUpperCase(),
          initialSupply: BigInt(
            parseAmount(values.mintedValue, values.numDecimals)
          ),
          numDecimals: BigInt(values.numDecimals),
          canFreeze: values.canFreeze,
          canWipe: values.canWipe,
          canPause: values.canPause,
          canChangeOwner: values.canChangeOwner,
          canUpgrade: values.canUpgrade,
          canAddSpecialRoles: values.canAddSpecialRoles
        }
      );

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

  const assetClassificationState = getIssueTokenAssetClassificationState({
    regulatedAsset: formik.values[IssueTokenFieldsEnum.regulatedAsset],
    assetClassification:
      formik.values[IssueTokenFieldsEnum.assetClassification],
    hasDrwaRegistry: Boolean(activeNetwork.drwaRegistryAddress),
    hasMrvRegistry: Boolean(activeNetwork.mrvRegistryAddress)
  });

  return {
    assetClassificationState,
    formik,
    transactionStatus,
    resetTransactionStatus
  };
};
