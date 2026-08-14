import { Button } from 'components/Button';
import { DataTestIdsEnum } from 'localConstants';

interface GrantRoleStepProps {
  collectionLabel: string;
  isGrantingRole: boolean;
  onGrantRole: () => void;
}

export const GrantRoleStep = ({
  collectionLabel,
  isGrantingRole,
  onGrantRole
}: GrantRoleStepProps) => (
  <div className='flex flex-col gap-4'>
    <div className='rounded-low border border-neutral-700 bg-neutral-950 p-4 text-sm'>
      <p className='mb-2 text-neutral-300'>
        This account doesn&apos;t have the required NFT role(s) on{' '}
        <span className='font-semibold text-neutral-100'>
          {collectionLabel}
        </span>{' '}
        yet.
      </p>
      <p className='text-neutral-400'>
        Issuing a collection doesn&apos;t grant them automatically — grant once,
        then continue to create your NFT/SFT.
      </p>
    </div>
    <Button
      className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
      data-testid={DataTestIdsEnum.grantCreateRoleBtn}
      disabled={isGrantingRole}
      onClick={onGrantRole}
      type='button'
    >
      {isGrantingRole ? 'Granting role...' : 'Grant Required Role'}
    </Button>
  </div>
);
