import { PropsWithChildren, ReactNode } from 'react';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useBackdropClickToClose, useCloseToolModal } from 'hooks';

interface FeaturePageLayoutProps extends PropsWithChildren {
  title: ReactNode;
  className?: string;
}

export const FeaturePageLayout = ({
  title,
  children,
  className = ''
}: FeaturePageLayoutProps) => {
  const closeToolModal = useCloseToolModal();
  const backdropHandlers = useBackdropClickToClose(closeToolModal);

  return (
    <div
      role='dialog'
      aria-modal='true'
      {...backdropHandlers}
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4'
    >
      <div
        onClick={(event) => event.stopPropagation()}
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
