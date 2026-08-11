import { PropsWithChildren, ReactNode } from 'react';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useCloseToolModal } from 'hooks';

interface FeaturePageLayoutProps extends PropsWithChildren {
  title: ReactNode;
  className?: string;
}

// Backdrop click intentionally does nothing -- confirmed live against the
// real MultiversX wallet's own Send modal: clicking outside it does not
// close it, only an explicit Close/Cancel/Done action does. This also
// avoids a real class of bug this project hit earlier (a mousedown that
// starts inside the modal, e.g. drag-selecting the amount field, but ends
// past the edge -- the browser resolves that click's target to this
// backdrop, closing the modal mid-edit).
export const FeaturePageLayout = ({
  title,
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
        className={`relative mx-auto flex w-full max-w-[530px] flex-col gap-4 overflow-y-auto rounded-3xl bg-neutral-900 p-8 ${className}`}
        style={{ maxHeight: '90vh' }}
      >
        <button
          type='button'
          onClick={closeToolModal}
          aria-label='Close'
          className='absolute right-6 top-6 text-neutral-500 hover:text-neutral-300'
        >
          <FontAwesomeIcon icon={faXmark} className='h-4 w-4' />
        </button>

        <h2 className='text-center text-xl font-semibold text-neutral-100'>
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
};
