import { MxLink } from 'components/MxLink';
import { CreateRecoverRoutesEnum } from 'pages/CreateRecover/routes';

// "Canopy Split" footer row (Section C of the design handoff, prototype
// .s1-newhere): "First time here?" / "Create a Dharitri wallet ->", the one
// content pairing the mockup actually shows for this row. The external
// "Get a Ledger" link this used to carry alongside it is dropped here, not
// because Ledger purchase stopped mattering, but because it's redundant
// with the Ledger provider row above (Section C's own copy audit already
// credits Ledger SAS there) -- this row's real job is the create-wallet
// hand-off, which is also the one action the mockup's copy audit calls out
// by name ("Create a Dharitri wallet").
export const DontHaveWalletPanel = () => {
  return (
    <div className='flex items-center justify-between font-canopySans text-[13px]'>
      <span className='text-canopy-offDim'>First time here?</span>
      <MxLink
        to={CreateRecoverRoutesEnum.create}
        className='group flex items-center gap-2 font-medium text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
      >
        Create a Dharitri wallet
        <span className='text-xs transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none'>
          →
        </span>
      </MxLink>
    </div>
  );
};
