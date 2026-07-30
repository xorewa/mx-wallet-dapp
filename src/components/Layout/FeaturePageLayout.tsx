import { PropsWithChildren, ReactNode } from 'react';

interface FeaturePageLayoutProps extends PropsWithChildren {
  title: ReactNode;
  className?: string;
}

export const FeaturePageLayout = ({
  title,
  children,
  className = ''
}: FeaturePageLayoutProps) => (
  <div
    className={`mx-auto flex w-full max-w-lg flex-col gap-4 rounded-medium bg-neutral-900 p-8 ${className}`}
  >
    <h2 className='text-center text-xl font-semibold text-neutral-100'>
      {title}
    </h2>
    {children}
  </div>
);
