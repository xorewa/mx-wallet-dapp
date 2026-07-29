import { MxLink } from 'components/MxLink';
import { CreateRecoverRoutesEnum } from 'pages/CreateRecover/routes';

export const DontHaveWalletPanel = () => {
  return (
    <div className='rounded-medium border border-neutral-800 p-6'>
      <h2 className='mb-4 text-base text-neutral-200'>
        Don&apos;t have a Wallet?
      </h2>
      <div className='flex flex-col gap-2 text-sm'>
        <a
          href='https://xportal.com/'
          target='_blank'
          rel='noreferrer'
          className='text-brand hover:underline'
        >
          Download the xPortal app ↗
        </a>
        <a
          href='https://www.ledger.com/'
          target='_blank'
          rel='noreferrer'
          className='text-brand hover:underline'
        >
          Get a Ledger ↗
        </a>
        <MxLink
          to={CreateRecoverRoutesEnum.create}
          className='text-brand hover:underline'
        >
          Create new wallet →
        </MxLink>
        <span
          title='Coming soon'
          className='cursor-not-allowed text-neutral-600'
        >
          Create new passkey wallet →
        </span>
      </div>
    </div>
  );
};
