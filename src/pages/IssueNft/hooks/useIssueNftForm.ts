import { useEffect, useState } from 'react';
import BigNumber from 'bignumber.js';
import { useFormik } from 'formik';
import { number, object, string } from 'yup';
import { useSendTransactions } from 'hooks';
import {
  Address,
  TokenManagementTransactionsFactory,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import { NftEnumType, useGetAccount, useGetNetworkConfig } from 'lib/sdkDapp';
import { useGetCollectionsQuery } from 'redux/endpoints';
import {
  CollectionForIssuance,
  findMintableCollection,
  isRegulatedCollection
} from '../helpers/collectionIssuance';
import { getGrantCreateRoleTransaction } from '../helpers/getGrantCreateRoleTransaction';
import { IssueNftFieldsEnum } from '../types';

// The API includes per-collection role info (role.canCreate etc.) that the SDK's
// CollectionType doesn't declare yet — extend it locally rather than widen the
// vendored type or the endpoint's declared return type.
type CollectionWithRole = CollectionForIssuance & {
  role?: {
    canCreate?: boolean;
    canAddQuantity?: boolean;
  };
};

interface UseIssueNftFormOptions {
  // Pre-resolves the collection field when this form is driven by the Issue
  // NFT wizard (collection already chosen/created in an earlier step),
  // instead of showing its own collection picker.
  initialCollection?: { label: string; value: string };
}

export const useIssueNftForm = (options?: UseIssueNftFormOptions) => {
  const { address } = useGetAccount();
  const { sendTransactions, transactionStatus, resetTransactionStatus } =
    useSendTransactions();
  // Granting the create/add-quantity role is a separate, smaller action from
  // the main "create NFT" submission — it needs its own independent status
  // (surfaced via the existing isGrantingRole flag below) so that a
  // successful role grant doesn't get treated as "the NFT was created" and
  // close the whole modal before the user submits the actual item.
  const {
    sendTransactions: sendRoleTransaction,
    transactionStatus: roleTransactionStatus
  } = useSendTransactions();
  const { isLoading, data, refetch } = useGetCollectionsQuery(address);
  const {
    network: { chainId }
  } = useGetNetworkConfig();
  const [selectedCollection, setSelectedCollection] =
    useState<CollectionWithRole>();
  const [isGrantingRole, setIsGrantingRole] = useState(false);
  const [awaitingRoleRefresh, setAwaitingRoleRefresh] = useState(false);
  const [creationError, setCreationError] = useState('');

  const verifyMintableCollection = async (identifier: string) => {
    setCreationError('');
    try {
      const { data: current, isError } = await refetch();
      const collection =
        !isError && findMintableCollection(current, identifier);
      if (collection) return collection;
    } catch {
      // Never sign an issuance request when current collection eligibility cannot be checked.
    }
    setCreationError(
      'Choose an available standard collection. Regulated assets cannot be created in this wallet.'
    );
    return undefined;
  };

  const collections =
    data
      ?.filter((collection) => !isRegulatedCollection(collection))
      .map((collection) => ({
        label: collection.name,
        value: collection.collection
      })) || [];

  const factory = new TokenManagementTransactionsFactory({
    config: new TransactionsFactoryConfig({ chainID: chainId })
  });

  const formik = useFormik({
    initialValues: {
      [IssueNftFieldsEnum.name]: '',
      [IssueNftFieldsEnum.quantity]: 1,
      [IssueNftFieldsEnum.royalties]: 1,
      [IssueNftFieldsEnum.collection]: options?.initialCollection ?? {
        label: '',
        value: ''
      },
      [IssueNftFieldsEnum.imageUrl]: ''
    },
    validationSchema: object().shape({
      name: string()
        .required('Required')
        .test(
          'validLength',
          'Must be between 3 - 50 characters long',
          (value) => Boolean(value && value.length >= 3 && value.length <= 50)
        ),
      quantity: number()
        .required('Required')
        .min(1, 'Should be greater than or equal to 1'),
      royalties: number()
        .required('Required')
        .min(0, 'Should be greater than or equal to 0')
        .max(100, 'Should be less than or equal to 100'),
      collection: object()
        .nullable()
        .required('Collection is required')
        .test('collection-selected', 'Collection is required', (value) =>
          Boolean((value as { value?: string })?.value)
        )
    }),
    onSubmit: async (values) => {
      if (!(await verifyMintableCollection(values.collection.value))) return;
      const transaction = await factory.createTransactionForCreatingNFT(
        new Address(address),
        {
          name: values.name,
          tokenIdentifier: values.collection.value,
          royalties: new BigNumber(values.royalties.toFixed(2))
            .multipliedBy(100)
            .toNumber(),
          initialQuantity: BigInt(values.quantity),
          hash: '',
          attributes: new Uint8Array(),
          uris: [values.imageUrl]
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

  // Re-derives whenever `data` changes too (not just the selected value) —
  // otherwise a role-grant's refetch() updates `data` with the new role,
  // but `selectedCollection` (and hasRequiredRoles below, computed from it)
  // stays pinned to the stale pre-refetch snapshot forever, since nothing
  // else re-triggers this effect for the same still-selected collection.
  useEffect(() => {
    const collection = data?.find(
      (col) =>
        col.collection === formik.values[IssueNftFieldsEnum.collection].value
    );

    setSelectedCollection(collection);
  }, [formik.values[IssueNftFieldsEnum.collection], data]);

  // Refetch once the role-grant transaction itself is confirmed on-chain --
  // was previously wired to the next new-block websocket event instead, but
  // that's a separate, independently-flaky subscription (confirmed live: it
  // can simply never fire on this project's ldevnet, leaving the wizard
  // stuck on "Grant the required role" even after the grant succeeded).
  // `roleTransactionStatus` is the same sdk-dapp polling-based tracker
  // already trusted elsewhere in this file (the main NFT-creation submit
  // above), so this reuses a mechanism already known to work rather than a
  // second, unproven one.
  useEffect(() => {
    if (awaitingRoleRefresh && roleTransactionStatus === 'success') {
      refetch();
      setAwaitingRoleRefresh(false);
    }
  }, [roleTransactionStatus]);

  // Issuing a collection does not itself grant the issuer the NFTRoleCreate
  // role — that's a separate on-chain transaction. Default to permissive
  // (true) when role info is missing so we never block a collection that
  // already has the role just because the API omitted the field.
  //
  // SFT mints additionally require ESDTRoleNFTAddQuantity whenever quantity
  // > 1 (protocol-enforced in the esdtNFTCreate builtin function) — this
  // form only allows quantity > 1 for SemiFungibleESDT collections, so only
  // gate on that role for that type.
  const needsAddQuantityRole =
    selectedCollection?.type === NftEnumType.SemiFungibleESDT;
  const hasRequiredRoles =
    selectedCollection?.role?.canCreate !== false &&
    (!needsAddQuantityRole ||
      selectedCollection?.role?.canAddQuantity !== false);

  const grantCreateRole = async () => {
    if (!selectedCollection) {
      return;
    }

    setIsGrantingRole(true);

    try {
      const collection = await verifyMintableCollection(
        selectedCollection.collection
      );
      if (!collection) return;
      const owner = new Address(address);
      const roleTransaction = await getGrantCreateRoleTransaction({
        factory,
        owner,
        collection
      });

      await sendRoleTransaction([roleTransaction]);
      setAwaitingRoleRefresh(true);
    } finally {
      setIsGrantingRole(false);
    }
  };

  return {
    formik,
    creationError,
    isLoading,
    collections,
    selectedCollection,
    hasRequiredRoles,
    grantCreateRole,
    isGrantingRole,
    transactionStatus,
    resetTransactionStatus
  };
};
