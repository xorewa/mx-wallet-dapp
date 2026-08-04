import type { PropsWithChildren, ReactNode } from 'react';
import { faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { WithClassnameType } from 'types';

interface CardType extends PropsWithChildren, WithClassnameType {
  title: string;
  description?: string;
  reference: string;
  anchor?: string;
  headerActions?: ReactNode;
}

export const Card = (props: CardType) => {
  const { title, children, description, reference, anchor, headerActions } =
    props;

  return (
    <div
      className='flex flex-col flex-1 rounded-medium bg-neutral-825 p-6 justify-center'
      data-testid={props['data-testid']}
      id={anchor}
    >
      <div className='flex items-center justify-between'>
        <h2 className='flex items-center text-xl font-medium text-neutral-100 group'>
          {title}
          <a
            href={reference}
            target='_blank'
            rel='noopener noreferrer'
            className='hidden group-hover:block ml-2 text-brand'
          >
            <FontAwesomeIcon icon={faInfoCircle} size='sm' />
          </a>
        </h2>
        {headerActions}
      </div>
      {description && <p className='text-neutral-500 mb-6'>{description}</p>}
      {children}
    </div>
  );
};
