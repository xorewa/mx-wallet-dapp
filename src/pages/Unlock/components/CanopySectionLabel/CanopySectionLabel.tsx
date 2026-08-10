interface CanopySectionLabelProps {
  children: string;
}

export const CanopySectionLabel = ({ children }: CanopySectionLabelProps) => {
  return (
    <div className='flex items-center gap-3.5 font-canopyMono text-[11.5px] uppercase tracking-[0.1em] text-canopy-offDim'>
      <span className='h-px flex-1 bg-canopy-line' />
      {children}
      <span className='h-px flex-1 bg-canopy-line' />
    </div>
  );
};
