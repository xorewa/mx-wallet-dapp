import { MouseEvent, PropsWithChildren, useEffect } from 'react';
import classNames from 'classnames';
import { WithClassnameType } from 'types';

/**
 * Local `ModalContainer` — v5-native replacement for the v4 `<ModalContainer>`
 * (removed in sdk-dapp v5). A controlled overlay modal: renders nothing when
 * `visible` is false; otherwise a fixed backdrop + centred dialog. Closes on
 * backdrop click and Escape, calling `onClose`.
 */

export interface ModalContainerPropsType
  extends PropsWithChildren,
    WithClassnameType {
  visible?: boolean;
  onClose?: () => void;
  'data-testid'?: string;
}

export const ModalContainer = ({
  visible = false,
  onClose,
  children,
  className,
  'data-testid': dataTestId
}: ModalContainerPropsType) => {
  useEffect(() => {
    if (!visible || !onClose) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [visible, onClose]);

  if (!visible) {
    return null;
  }

  const onBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose?.();
    }
  };

  return (
    <div
      data-testid={dataTestId}
      onClick={onBackdropClick}
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 overflow-y-auto'
    >
      <div
        className={classNames(
          'relative bg-white rounded-lg shadow-xl w-full max-w-lg mx-4',
          className
        )}
      >
        {children}
      </div>
    </div>
  );
};
