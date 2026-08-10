import { PropsWithChildren, useEffect } from 'react';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
// Imported from its own folder, not the app-wide `hooks` barrel -- this
// component is deliberately kept free of app-level dependencies (see below),
// and the barrel re-exports hooks that pull in redux/router.
import { useBackdropClickToClose } from 'hooks/useBackdropClickToClose';

export interface LoginModalProps extends PropsWithChildren {
  isOpen: boolean;
  title: string;
  onClose: () => void;
}

/**
 * Self-contained modal replacing the old MvxSidePanel-based PanelWrapper.
 * Rendered by BaseFileLoginPanel.showPanel into its own React root, so it has
 * no app-level dependencies. Overlay click + Escape trigger onClose.
 */
export const LoginModal = ({
  isOpen,
  title,
  onClose,
  children
}: LoginModalProps) => {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const backdropHandlers = useBackdropClickToClose(onClose);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role='dialog'
      aria-modal='true'
      aria-label={title}
      {...backdropHandlers}
      className='fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4'
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className='relative w-full max-w-[730px] overflow-y-auto rounded-3xl bg-neutral-950 p-8'
        style={{ maxHeight: '90vh' }}
      >
        <button
          type='button'
          aria-label='Close'
          onClick={onClose}
          className='absolute right-6 top-6 text-neutral-500 hover:text-neutral-300'
        >
          <FontAwesomeIcon icon={faXmark} className='h-4 w-4' />
        </button>

        <h2 className='mb-6 text-center text-xl font-semibold text-neutral-100'>
          {title}
        </h2>

        {children}
      </div>
    </div>
  );
};

export default LoginModal;
