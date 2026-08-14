import type { PropsWithChildren, ReactNode } from 'react';

// Shared header-action link classNames, so every CanopyPanel consumer
// (MxLink or <button>) looks identical. Section A: plain text, not a
// bordered pill -- "title + count + one text action" is the unified
// header recipe; a pill read as a second, competing button next to the
// panel's real content.
export const canopyPanelLinkClassName =
  'text-[13px] font-medium text-brand hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg2';
export const canopyPanelSecondaryLinkClassName =
  'text-[13px] font-medium text-canopy-offDim hover:text-canopy-off focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg2';
// Kept as an alias so nothing outside this file needs to know the pill
// style was retired -- same value as canopyPanelLinkClassName.
export const canopyPanelPillClassName = canopyPanelLinkClassName;

interface CanopyPanelProps extends PropsWithChildren {
  title: string;
  count?: number;
  headerAction?: ReactNode;
  anchor?: string;
  className?: string;
}

// "Canopy Dashboard" shared module-panel shell (canopy-dashboard-dev-spec.md
// §4.7 / prototype .panel/.panel-head). Replaces the old Card/Widget's
// hover-reveal API-reference info-icon link with an explicit, always-visible
// header action (usually "View all →"/"Open →") -- a deliberate tradeoff:
// the old link was low-value/developer-facing and only discoverable on
// hover, the new one is real navigation that's always visible.
export const CanopyPanel = ({
  title,
  count,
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
      <div className='flex items-center justify-between border-b border-canopy-line px-5 pb-3.5 pt-[18px]'>
        <h3 className='text-base font-medium text-canopy-off'>
          {title}
          {typeof count === 'number' && (
            <span className='ml-1.5 font-canopyMono text-xs font-normal text-canopy-offDim'>
              {count}
            </span>
          )}
        </h3>
        {headerAction && (
          <div className='flex items-center gap-3.5'>{headerAction}</div>
        )}
      </div>
      {children}
    </div>
  );
};
