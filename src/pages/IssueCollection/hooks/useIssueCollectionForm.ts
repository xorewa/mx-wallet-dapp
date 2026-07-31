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
import { useGetAccount, useGetNetworkConfig } from 'lib/sdkDapp';
import { NftEnumType } from 'lib/sdkDapp';
import { CollectionTypeByNftEnum } from 'localConstants';
import { networkSelector } from 'redux/selectors';
import { getIssueTokenAssetClassificationState } from '../../IssueToken/helpers/getIssueTokenAssetClassificationState';
import { AssetClassificationEnum } from '../../IssueToken/types';
import { IssueCollectionFieldsEnum } from '../types';

export const useIssueCollectionForm = () => {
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
  const nft =
    CollectionTypeByNftEnum[NftEnumType.NonFungibleESDT].toUpperCase();
  const sft =
    CollectionTypeByNftEnum[NftEnumType.SemiFungibleESDT].toUpperCase();
  const meta = CollectionTypeByNftEnum[NftEnumType.MetaESDT].toUpperCase();

  const formik = useFormik({
    initialValues: {
      [IssueCollectionFieldsEnum.tokenName]: '',
      [IssueCollectionFieldsEnum.tokenTicker]: '',
      [IssueCollectionFieldsEnum.tokenType]: nft,
      [IssueCollectionFieldsEnum.numDecimals]: 0,
      [IssueCollectionFieldsEnum.canFreeze]: false,
      [IssueCollectionFieldsEnum.canWipe]: false,
      [IssueCollectionFieldsEnum.canPause]: false,
      [IssueCollectionFieldsEnum.canTransferNFTCreateRole]: false,
      [IssueCollectionFieldsEnum.canChangeOwner]: false,
      [IssueCollectionFieldsEnum.canUpgrade]: true,
      [IssueCollectionFieldsEnum.canAddSpecialRoles]: true,
      [IssueCollectionFieldsEnum.regulatedAsset]: false,
      [IssueCollectionFieldsEnum.assetClassification]:
        AssetClassificationEnum.rwa,
      [IssueCollectionFieldsEnum.auditorAddress]: '',
      [IssueCollectionFieldsEnum.basketDescription]: '',
      [IssueCollectionFieldsEnum.mrvEvidenceUri]: ''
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
      numDecimals: string().when(IssueCollectionFieldsEnum.tokenType, {
        is: meta,
        then: (schema) =>
          schema
            .matches(/^[0-9]*$/, 'Invalid number')
            .required('Required')
            .test('validLength', 'Must be between 0 - 18', (value) =>
              Boolean(value && parseInt(value) >= 0 && parseInt(value) <= 18)
            ),
        otherwise: (schema) => schema
      }),
      canFreeze: boolean(),
      canWipe: boolean(),
      canPause: boolean(),
      canTransferNFTCreateRole: boolean(),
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

      const commonOptions = {
        tokenName: values.tokenName,
        tokenTicker: values.tokenTicker.toUpperCase(),
        canFreeze: values.canFreeze,
        canWipe: values.canWipe,
        canPause: values.canPause,
        canTransferNFTCreateRole: values.canTransferNFTCreateRole,
        canChangeOwner: values.canChangeOwner,
        canUpgrade: values.canUpgrade,
        canAddSpecialRoles: values.canAddSpecialRoles
      };

      const sender = new Address(address);
      const transaction = await (values.tokenType === sft
        ? factory.createTransactionForIssuingSemiFungible(sender, commonOptions)
        : values.tokenType === meta
        ? factory.createTransactionForRegisteringMetaESDT(sender, {
            ...commonOptions,
            numDecimals: BigInt(values.numDecimals)
          })
        : factory.createTransactionForIssuingNonFungible(
            sender,
            commonOptions
          ));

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
    regulatedAsset: formik.values[IssueCollectionFieldsEnum.regulatedAsset],
    assetClassification:
      formik.values[IssueCollectionFieldsEnum.assetClassification],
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
