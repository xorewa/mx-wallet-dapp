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
import {
  useGetAccount,
  useGetAccountInfo,
  useGetNetworkConfig
} from 'lib/sdkDapp';
import { CollectionType } from 'lib/sdkDapp';
import { useGetCollectionsQuery } from 'redux/endpoints';
import { getGrantCreateRoleTransaction } from '../helpers/getGrantCreateRoleTransaction';
import { IssueNftFieldsEnum } from '../types';

// The API includes per-collection role info (role.canCreate etc.) that the SDK's
// CollectionType doesn't declare yet — extend it locally rather than widen the
// vendored type or the endpoint's declared return type.
type CollectionWithRole = CollectionType & {
  role?: {
    canCreate?: boolean;
  };
};

export const useIssueNftForm = () => {
  const { address } = useGetAccount();
  const { websocketEvent } = useGetAccountInfo();
  const { sendTransactions } = useSendTransactions();
  const { isLoading, data, refetch } = useGetCollectionsQuery(address);
  const {
    network: { chainId }
  } = useGetNetworkConfig();
  const [selectedCollection, setSelectedCollection] =
    useState<CollectionWithRole>();
  const [isGrantingRole, setIsGrantingRole] = useState(false);
  const [awaitingRoleRefresh, setAwaitingRoleRefresh] = useState(false);

  const collections =
    data?.map((collection) => ({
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
      [IssueNftFieldsEnum.collection]: { label: '', value: '' },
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
      formik.resetForm();
    }
  });

  useEffect(() => {
    const collection = data?.find(
      (col) =>
        col.collection === formik.values[IssueNftFieldsEnum.collection].value
    );

    setSelectedCollection(collection);
  }, [formik.values[IssueNftFieldsEnum.collection]]);

  // Mirrors the Faucet/Dashboard pattern: a sent transaction doesn't confirm
  // synchronously, so wait for the next new-block websocket event (rather than
  // a fixed timeout) before refetching to pick up the updated role.
  useEffect(() => {
    if (awaitingRoleRefresh) {
      refetch();
      setAwaitingRoleRefresh(false);
    }
  }, [websocketEvent]);

  // Issuing a collection does not itself grant the issuer the NFTRoleCreate
  // role — that's a separate on-chain transaction. Default to permissive
  // (true) when role info is missing so we never block a collection that
  // already has the role just because the API omitted the field.
  const canCreateOnSelectedCollection =
    selectedCollection?.role?.canCreate !== false;

  const grantCreateRole = async () => {
    if (!selectedCollection) {
      return;
    }

    setIsGrantingRole(true);

    try {
      const owner = new Address(address);
      const roleTransaction = await getGrantCreateRoleTransaction({
        factory,
        owner,
        collection: selectedCollection
      });

      await sendTransactions([roleTransaction]);
      setAwaitingRoleRefresh(true);
    } finally {
      setIsGrantingRole(false);
    }
  };

  return {
    formik,
    isLoading,
    collections,
    selectedCollection,
    canCreateOnSelectedCollection,
    grantCreateRole,
    isGrantingRole
  };
};
