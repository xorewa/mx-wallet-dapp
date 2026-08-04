import type { PropsWithChildren } from 'react';

export const PageWrapper = ({ children }: PropsWithChildren) => {
  return (
    <div className='flex flex-1 rounded-xl bg-neutral-825 p-6 sm:flex-row items-center justify-center'>
      {children}
    </div>
  );
};
