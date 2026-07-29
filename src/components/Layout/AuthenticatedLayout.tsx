import type { PropsWithChildren } from 'react';
import { AuthRedirectWrapper } from 'wrappers/AuthRedirectWrapper';
import { ActionRail } from './ActionRail';
import { Footer } from './Footer';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export const AuthenticatedLayout = ({ children }: PropsWithChildren) => {
  return (
    <div className='flex h-screen flex-col overflow-hidden bg-neutral-950 text-neutral-200'>
      <TopBar />
      <div className='flex min-h-0 flex-1'>
        <Sidebar />
        <main className='flex flex-1 flex-col overflow-y-auto p-6'>
          <AuthRedirectWrapper>{children}</AuthRedirectWrapper>
          <Footer />
        </main>
        <ActionRail />
      </div>
    </div>
  );
};
