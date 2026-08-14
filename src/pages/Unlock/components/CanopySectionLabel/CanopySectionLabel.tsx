interface CanopySectionLabelProps {
  children: string;
}

// One divider pattern for the whole screen (Section C of the design
// handoff) -- retires the flanking-line style this used to have (was
// unique to "Connection Methods") in favour of the plain left-aligned
// label every group now shares.
export const CanopySectionLabel = ({ children }: CanopySectionLabelProps) => {
  return (
    <div className='mb-3.5 font-canopyMono text-[11.5px] uppercase tracking-[0.1em] text-canopy-offDim'>
      {children}
    </div>
  );
};
