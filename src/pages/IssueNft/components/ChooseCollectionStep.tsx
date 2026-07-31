import { useEffect, useState } from 'react';
import Select from 'react-select';
import { Button } from 'components/Button';
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useGetAccount, useGetAccountInfo } from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';
import { IssueCollectionFields } from 'pages/IssueCollection/components';
import { useIssueCollectionForm } from 'pages/IssueCollection/hooks';
import { useGetCollectionsQuery } from 'redux/endpoints';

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

  const {
    formik,
    assetClassificationState,
    transactionStatus,
    resetTransactionStatus
  } = useIssueCollectionForm();

  const collections =
    data?.map((collection) => ({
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
      const match = refetched?.find((col) => col.name === issuedName);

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
        <IssueCollectionFields
          formik={formik}
          assetClassificationState={assetClassificationState}
        />
        <div className='mt-4 flex flex-col gap-2'>
          <Button
            className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
            data-testid={DataTestIdsEnum.issueCollectionBtn}
            disabled={!assetClassificationState.isRegistrySupported}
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
          Choose an existing collection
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
              backgroundColor: '#0a0a0a',
              borderColor: '#404040',
              minHeight: '38px'
            }),
            singleValue: (base) => ({ ...base, color: '#e5e5e5' }),
            input: (base) => ({ ...base, color: '#e5e5e5' }),
            placeholder: (base) => ({ ...base, color: '#525252' }),
            menu: (base) => ({
              ...base,
              backgroundColor: '#202020',
              border: '1px solid #404040'
            }),
            option: (base, state) => ({
              ...base,
              backgroundColor: state.isFocused ? '#262626' : '#202020',
              color: '#e5e5e5'
            }),
            indicatorSeparator: (base) => ({
              ...base,
              backgroundColor: '#404040'
            })
          }}
        />
      </div>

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
          disabled={!selected}
          onClick={() => selected && onResolved(selected)}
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
