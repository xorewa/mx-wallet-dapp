import { PropsWithChildren, ReactNode } from 'react';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useCloseToolModal } from 'hooks';

interface FeaturePageLayoutProps extends PropsWithChildren {
  title: ReactNode;
  // Optional per-step chrome (Section B / canopy-dashboard-dev-spec.md):
  // a real progress bar + "Step N of M · Name" label in the header,
  // replacing the old pattern of two centred grey words as the only
  // indication of a multi-step flow. Undefined on every single-step
  // consumer (Receive/Buy/Faucet/etc.) -- both are additive, no-op unless
  // a consumer opts in.
  stepLabel?: string;
  progress?: number;
  className?: string;
}

// Shared action-row button recipe (Section B: "Cancel and commit are one
// row with weighted widths" -- retires "primary centred, Cancel as a
// full-width text link beneath"). Exported so every consumer (Send today;
// Receive/Register Token/Sovereign Transfer/Set Guardian/Add Nodes as this
// plan reaches them) gets identical buttons without copy-pasting classes.
export const featurePageLayoutActionRowClassName =
  'flex gap-2.5 border-t border-canopy-line pt-[18px]';
export const featurePageLayoutCancelClassName =
  'flex-1 rounded-[8px] border border-canopy-lineStrong bg-transparent py-[11px] text-center text-sm font-medium text-canopy-off transition-colors hover:bg-canopy-bg3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest';
export const featurePageLayoutCommitClassName =
  'flex-[2] rounded-[8px] border-0 bg-brand py-[11px] text-center text-sm font-semibold text-neutral-900 transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-off focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg2';

// Shared field recipe (Section B / "the invisible-input fix"): 11px mono
// caps label, neutral-950 well, 8px radius. Every label carries an explicit
// color -- the old recipe (`block text-sm font-bold`) had none, which
// inherited UA black outside the authenticated shell's own text-neutral-200
// root (bug #1). IssueToken and RegisterToken share this exact recipe
// verbatim; Send keeps its own local copy (fields there default to mono and
// vary padding per-field for the amount/data inputs, so it isn't a clean
// match for this shared constant).
export const featurePageLayoutFieldLabelClassName =
  'block font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim';
export const featurePageLayoutFieldWellClassName =
  'block w-full rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px] text-sm text-canopy-off placeholder-canopy-offDim/60';

// Backdrop click intentionally does nothing -- confirmed live against the
// real MultiversX wallet's own Send modal: clicking outside it does not
// close it, only an explicit Close/Cancel/Done action does. This also
// avoids a real class of bug this project hit earlier (a mousedown that
// starts inside the modal, e.g. drag-selecting the amount field, but ends
// past the edge -- the browser resolves that click's target to this
// backdrop, closing the modal mid-edit).
export const FeaturePageLayout = ({
  title,
  stepLabel,
  progress,
  children,
  className = ''
}: FeaturePageLayoutProps) => {
  const closeToolModal = useCloseToolModal();

  return (
    <div
      role='dialog'
      aria-modal='true'
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4'
    >
      <div
        className={`relative mx-auto flex w-full max-w-[540px] flex-col overflow-y-auto rounded-high border border-canopy-line bg-canopy-bg2 font-canopySans ${className}`}
        style={{ maxHeight: '90vh' }}
      >
        <div className='flex items-center justify-between border-b border-canopy-line px-5 py-[18px]'>
          <div className='flex items-center gap-3'>
            <h2 className='text-base font-medium text-canopy-off'>{title}</h2>
            {stepLabel && (
              <span className='font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim'>
                {stepLabel}
              </span>
            )}
          </div>
          <button
            type='button'
            onClick={closeToolModal}
            aria-label='Close'
            className='flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] text-canopy-offDim hover:bg-canopy-bg3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest'
          >
            <FontAwesomeIcon icon={faXmark} className='h-3.5 w-3.5' />
          </button>
        </div>
        {typeof progress === 'number' && (
          <div className='h-[2px] bg-canopy-bg3'>
            <div
              className='h-[2px] bg-brand transition-[width]'
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        )}
        <div className='flex flex-col gap-[18px] p-5'>{children}</div>
      </div>
    </div>
  );
};
