import { useState } from 'react';
import { MxLink } from 'components/MxLink';
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useCloseToolModal } from 'hooks';
import { RouteNamesEnum } from 'localConstants/routes';
import {
  ChooseCollectionStep,
  ResolvedCollection
} from './ChooseCollectionStep';
import { CreateItemFields } from './CreateItemFields';
import { GrantRoleStep } from './GrantRoleStep';
import { WizardStepHeader } from './WizardStepHeader';
import { useIssueNftForm } from '../hooks';
import { isRegulatedCollection } from '../helpers/collectionIssuance';

// Once a collection is resolved (chosen or newly issued), this owns the
// item-creation phase: grant the required role first if missing, then
// create the NFT/SFT — one useIssueNftForm instance for the whole phase so
// both sub-steps (and the step-count snapshot below) share the same
// transactionStatus/selectedCollection state.
const ItemPhase = ({
  collection,
  onBack
}: {
  collection: ResolvedCollection;
  onBack: () => void;
}) => {
  const closeToolModal = useCloseToolModal();
  const {
    formik,
    creationError,
    isLoading,
    selectedCollection,
    hasRequiredRoles,
    grantCreateRole,
    isGrantingRole,
    transactionStatus,
    resetTransactionStatus
  } = useIssueNftForm({ initialCollection: collection });

  // Snapshot whether the role step is needed once the collection's role
  // status first resolves, so "Step X of Y" doesn't renumber under the user
  // mid-flow once a role is granted.
  const [totalSteps, setTotalSteps] = useState<number | null>(null);

  if (totalSteps === null && !isLoading && selectedCollection) {
    setTotalSteps(hasRequiredRoles ? 2 : 3);
  }

  if (transactionStatus !== 'idle') {
    return (
      <TransactionProcessingScreen
        status={transactionStatus}
        successMessage='Done! Check the NFTs/Tokens dashboard once confirmed on-chain.'
        failMessage='That transaction failed. Please check your balance and try again.'
        onDone={closeToolModal}
        onTryAgain={resetTransactionStatus}
      />
    );
  }

  if (selectedCollection && isRegulatedCollection(selectedCollection)) {
    return (
      <>
        <p role='alert'>Regulated assets cannot be created in this wallet.</p>
        <button type='button' className='text-brand' onClick={onBack}>
          Back
        </button>
      </>
    );
  }

  const resolvedTotalSteps = totalSteps ?? (hasRequiredRoles ? 2 : 3);

  if (!hasRequiredRoles) {
    return (
      <>
        <WizardStepHeader
          current={resolvedTotalSteps - 1}
          total={resolvedTotalSteps}
          title='Grant the required role'
        />
        {creationError && <p role='alert'>{creationError}</p>}
        <GrantRoleStep
          collectionLabel={collection.label}
          isGrantingRole={isGrantingRole}
          onGrantRole={grantCreateRole}
        />
        <button
          className='mt-2 block w-full px-4 py-2 text-center text-sm text-brand'
          onClick={onBack}
          type='button'
        >
          Back
        </button>
      </>
    );
  }

  return (
    <>
      <WizardStepHeader
        current={resolvedTotalSteps}
        total={resolvedTotalSteps}
        title={`Create your item in ${collection.label}`}
      />
      {creationError && <p role='alert'>{creationError}</p>}
      <CreateItemFields
        formik={formik}
        selectedCollection={selectedCollection}
      />
      <MxLink
        className='mt-2 block w-full px-4 py-2 text-center text-sm text-brand'
        to={RouteNamesEnum.dashboard}
      >
        Cancel
      </MxLink>
    </>
  );
};

export const IssueNftWizard = () => {
  const [resolvedCollection, setResolvedCollection] =
    useState<ResolvedCollection | null>(null);
  const closeToolModal = useCloseToolModal();

  if (!resolvedCollection) {
    return (
      <>
        <WizardStepHeader current={1} total={2} title='Choose collection' />
        <ChooseCollectionStep
          onResolved={setResolvedCollection}
          onCancel={closeToolModal}
        />
      </>
    );
  }

  return (
    <ItemPhase
      collection={resolvedCollection}
      onBack={() => setResolvedCollection(null)}
    />
  );
};
