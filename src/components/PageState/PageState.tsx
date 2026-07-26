import { ReactNode } from 'react';
import { IconDefinition, SizeProp } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { WithClassnameType } from 'types';

/**
 * Local `PageState` — v5-native replacement for the v4 `<PageState>` presentational
 * component (removed in sdk-dapp v5 along with all React UI). Renders an optional
 * FontAwesome icon, title and description, centred. Matches the props the wallet
 * call sites use (`icon`, `iconClass`, `iconSize`, `title`, `description`).
 */

export interface PageStatePropsType extends WithClassnameType {
  icon?: IconDefinition | null;
  iconClass?: string;
  iconSize?: SizeProp;
  title?: ReactNode;
  description?: ReactNode;
}

export const PageState = ({
  icon,
  iconClass,
  iconSize,
  title,
  description,
  className
}: PageStatePropsType) => (
  <div
    className={classNames(
      'flex flex-col items-center justify-center text-center gap-3 w-full',
      className
    )}
  >
    {icon && (
      <FontAwesomeIcon icon={icon} size={iconSize} className={iconClass} />
    )}
    {title && (
      <div className='text-xl font-semibold text-gray-800'>{title}</div>
    )}
    {description && (
      <div className='text-sm text-gray-500 w-full'>{description}</div>
    )}
  </div>
);
