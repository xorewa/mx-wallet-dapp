import type { PropsWithChildren, ReactNode } from 'react';

// Shared "View All" / "Open Dashboard" header-action pill className, so
// every CanopyPanel consumer (MxLink or <button>) looks identical.
export const canopyPanelPillClassName =
  'rounded-full border border-canopy-lineStrong px-3 py-1.5 text-xs text-canopy-offDim transition-colors hover:border-canopy-forest hover:text-canopy-off focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg2';

interface CanopyPanelProps extends PropsWithChildren {
  title: string;
  headerAction?: ReactNode;
  anchor?: string;
  className?: string;
}

// "Canopy Dashboard" shared module-panel shell (canopy-dashboard-dev-spec.md
// §4.7 / prototype .panel/.panel-head). Replaces the old Card/Widget's
// hover-reveal API-reference info-icon link with an explicit, always-visible
// header action pill (usually "View All"/"Open Dashboard") -- a deliberate
// tradeoff: the old link was low-value/developer-facing and only discoverable
// on hover, the new pill is real navigation that's always visible.
export const CanopyPanel = ({
  title,
  headerAction,
  anchor,
  className = '',
  children
}: CanopyPanelProps) => {
  return (
    <div
      id={anchor}
      className={`rounded-[14px] border border-canopy-line bg-canopy-bg2 font-canopySans ${className}`}
    >
      <div className='flex items-center justify-between border-b border-canopy-line px-[22px] py-5'>
        <h3 className='text-[15.5px] font-medium text-canopy-off'>{title}</h3>
        {headerAction}
      </div>
      {children}
    </div>
  );
};
