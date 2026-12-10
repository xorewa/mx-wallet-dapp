import { useEffect, useState } from 'react';
import Select from 'react-select';
import { Button } from 'components/Button';
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useGetAccount, useGetAccountInfo } from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';
import { IssueCollectionFields } from 'pages/IssueCollection/components';
import { useIssueCollectionForm } from 'pages/IssueCollection/hooks';
import { useGetCollectionsQuery } from 'redux/endpoints';
import {
  findMintableCollection,
  isRegulatedCollection
} from '../helpers/collectionIssuance';

export interface ResolvedCollection {
  label: string;
  value: string;
}

interface ChooseCollectionStepProps {
  onResolved: (collection: ResolvedCollection) => void;
  onCancel: () => void;
}

export const ChooseCollectionStep = ({
  onResolved,
  onCancel
}: ChooseCollectionStepProps) => {
  const { address } = useGetAccount();
  const { websocketEvent } = useGetAccountInfo();
  const { data, isLoading, refetch } = useGetCollectionsQuery(address);
  const [mode, setMode] = useState<'choose' | 'create'>('choose');
  const [selected, setSelected] = useState<ResolvedCollection | null>(null);
  const [awaitingNewCollection, setAwaitingNewCollection] = useState(false);

  const { formik, transactionStatus, resetTransactionStatus } =
    useIssueCollectionForm();

  const collections =
    data
      ?.filter((collection) => !isRegulatedCollection(collection))
      .map((collection) => ({
        label: collection.name,
        value: collection.collection
      })) ?? [];

  // Once the issue-collection transaction confirms, wait for the next block
  // and try to find the freshly issued collection by name so the wizard can
  // move straight on to the next step without the user re-selecting it.
  useEffect(() => {
    if (transactionStatus === 'success') {
      setAwaitingNewCollection(true);
    }
  }, [transactionStatus]);

  useEffect(() => {
    if (!awaitingNewCollection) {
      return;
    }

    refetch().then(({ data: refetched }) => {
      const issuedName = formik.values.tokenName;
      const match = refetched?.find(
        (col) => col.name === issuedName && !isRegulatedCollection(col)
      );

      setAwaitingNewCollection(false);

      if (match) {
        onResolved({ label: match.name, value: match.collection });
      } else {
        // Fell back to manual selection — the collection didn't show up in
        // this refetch yet (indexing lag); the dropdown will pick it up on
        // a later refetch instead of silently stalling here.
        setMode('choose');
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [websocketEvent]);

  if (mode === 'create') {
    if (transactionStatus === 'fail') {
      return (
        <TransactionProcessingScreen
          status={transactionStatus}
          successMessage=''
          failMessage='Collection issuance failed. Please check your balance and try again.'
          onDone={() => setMode('choose')}
          onTryAgain={resetTransactionStatus}
        />
      );
    }

    if (transactionStatus === 'pending' || awaitingNewCollection) {
      return (
        <TransactionProcessingScreen
          status='pending'
          successMessage=''
          onDone={() => setMode('choose')}
          onTryAgain={() => setMode('choose')}
        />
      );
    }

    return (
      <form onSubmit={formik.handleSubmit} noValidate>
        <IssueCollectionFields formik={formik} />
        <div className='mt-4 flex flex-col gap-2'>
          <Button
            className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
            data-testid={DataTestIdsEnum.issueCollectionBtn}
            type='submit'
          >
            Continue
          </Button>
          <Button
            className='w-full rounded-low border border-neutral-700 py-2.5 text-sm font-semibold text-neutral-300'
            onClick={() => setMode('choose')}
            type='button'
          >
            Back
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col'>
        <label className='mb-2 block text-sm font-bold text-neutral-300'>
          Choose an existing standard collection
        </label>
        <Select
          className='w-full text-sm'
          isLoading={isLoading}
          options={collections}
          onChange={(option) => setSelected(option)}
          value={selected}
          styles={{
            control: (base) => ({
              ...base,
              backgroundColor: '#030504',
              borderColor: '#2a4235',
              minHeight: '38px'
            }),
            singleValue: (base) => ({ ...base, color: '#e8f2eb' }),
            input: (base) => ({ ...base, color: '#e8f2eb' }),
            placeholder: (base) => ({ ...base, color: '#3f5d4c' }),
            menu: (base) => ({
              ...base,
              backgroundColor: '#132218',
              border: '1px solid #2a4235'
            }),
            option: (base, state) => ({
              ...base,
              backgroundColor: state.isFocused ? '#1c3025' : '#132218',
              color: '#e8f2eb'
            }),
            indicatorSeparator: (base) => ({
              ...base,
              backgroundColor: '#2a4235'
            })
          }}
        />
      </div>

      <p className='text-sm text-canopy-offDim'>
        Regulated assets can be viewed in your wallet, but cannot be created
        here.
      </p>
      <div className='flex items-center gap-3 text-xs text-neutral-500'>
        <div className='h-px flex-1 bg-neutral-800' />
        or
        <div className='h-px flex-1 bg-neutral-800' />
      </div>

      <Button
        className='w-full rounded-low border border-brand py-2.5 text-sm font-semibold text-brand'
        onClick={() => setMode('create')}
        type='button'
      >
        Issue a new collection
      </Button>

      <div className='mt-2 flex flex-col gap-2'>
        <Button
          className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
          data-testid={DataTestIdsEnum.issueNftBtn}
          disabled={!selected || !findMintableCollection(data, selected.value)}
          onClick={() => {
            if (selected && findMintableCollection(data, selected.value))
              onResolved(selected);
          }}
          type='button'
        >
          Continue
        </Button>
        <Button
          className='w-full rounded-low border border-neutral-700 py-2.5 text-sm font-semibold text-neutral-300'
          onClick={onCancel}
          type='button'
        >
          Cancel
        </Button>
      </div>
    </div>
  );
};
