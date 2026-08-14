import { useEffect } from 'react';
import { useFormik } from 'formik';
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
import { IssueCollectionFieldsEnum } from '../types';

// canChangeOwner/canUpgrade/canAddSpecialRoles are not exposed as user
// toggles here, matching the real production wallet.multiversx.com Issue
// Collection screen (verified directly against live screenshots -- it only
// shows Freezable/Wipeable/Pauseable/Transferable Create Role for NFT, SFT,
// and MetaESDT alike). They're still required (non-optional) fields on the
// SDK's IssueNonFungibleInput/IssueSemiFungibleInput/RegisterMetaESDTInput
// types, so a value must still be sent:
// - canAddSpecialRoles MUST be true: the wizard's own GrantRoleStep (see
//   helpers/getGrantCreateRoleTransaction.ts) sets the NFTCreate/AddQuantity
//   role right after issuance, and the ESDT system SC rejects setSpecialRole
//   entirely on a token issued with canAddSpecialRoles=false -- false here
//   would break the mint-after-issue flow, not just look different.
// - canChangeOwner/canUpgrade have no such dependency anywhere in this
//   wallet's own code, so false (the conservative "don't need this") is
//   used for both.
const canChangeOwner = false;
const canUpgrade = false;
const canAddSpecialRoles = true;

export const useIssueCollectionForm = () => {
  const { address } = useGetAccount();
  const { sendTransactions, transactionStatus, resetTransactionStatus } =
    useSendTransactions();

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
      [IssueCollectionFieldsEnum.canTransferNFTCreateRole]: false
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
      canTransferNFTCreateRole: boolean()
    }),
    onSubmit: async (values) => {
      const commonOptions = {
        tokenName: values.tokenName,
        tokenTicker: values.tokenTicker.toUpperCase(),
        canFreeze: values.canFreeze,
        canWipe: values.canWipe,
        canPause: values.canPause,
        canTransferNFTCreateRole: values.canTransferNFTCreateRole,
        canChangeOwner,
        canUpgrade,
        canAddSpecialRoles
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

  return {
    formik,
    transactionStatus,
    resetTransactionStatus
  };
};
