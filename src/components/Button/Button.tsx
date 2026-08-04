import type { PropsWithChildren, MouseEvent } from 'react';
import { WithClassnameType } from 'types';

interface ButtonType extends WithClassnameType, PropsWithChildren {
  onClick?: (e: MouseEvent) => void;
  disabled?: boolean;
  dataTestId?: string;
  dataCy?: string;
  id?: string;
  type?: 'button' | 'submit' | 'reset';
}

export const Button = ({
  children,
  onClick,
  disabled = false,
  type = 'button',
  id,
  className = 'inline-block rounded-lg px-3 py-2 text-center hover:no-underline my-0 bg-brand text-neutral-900 hover:bg-brand-dark mr-0 disabled:bg-neutral-700 disabled:text-neutral-400 disabled:cursor-not-allowed',
  dataTestId,
  ...otherProps
}: ButtonType) => {
  return (
    <button
      className={className}
      data-testid={dataTestId}
      disabled={disabled}
      id={id}
      onClick={onClick}
      type={type}
      {...otherProps}
    >
      {children}
    </button>
  );
};
