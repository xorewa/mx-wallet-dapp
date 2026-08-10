import { ReactNode } from 'react';

interface CanopyGroupProps {
  label: string;
  children: ReactNode;
}

// "Advanced Options" / "Don't Have a Wallet?" group pattern (prototype
// .s1-group/.s1-group-label): bordered-top + plain uppercase mono label.
// The written spec (canopy-unlock-dev-spec.md §4.4/§4.5) says these reuse
// the flanking-line §4.2 divider used by "Connection Methods", but the
// prototype's actual CSS gives them this different, simpler pattern instead
// -- per the spec's own tie-break rule, the prototype wins for layout/markup.
export const CanopyGroup = ({ label, children }: CanopyGroupProps) => {
  return (
    <div className='mt-[30px] border-t border-canopy-line pt-[22px] font-canopySans'>
      <div className='mb-3.5 font-canopyMono text-[11px] uppercase tracking-[0.11em] text-canopy-offDim'>
        {label}
      </div>
      {children}
    </div>
  );
};
