// "Canopy Split" brand panel (canopy-unlock-dev-spec.md §3.2 / prototype
// .s1-left): "THE STACK" ecosystem list top, tagline anchored to the bottom.
// The wordmark that used to duplicate here (also shown in UnlockHeader) was
// dropped at the user's explicit request -- header is now the single place
// it appears. The prototype's topographic SVG contour-line motif was also
// dropped in favor of this real content list, per the user-provided
// reference mockup (dharitri-unlock-triptych.png) -- confirmed real,
// verbatim ecosystem copy, not placeholder text.
// Stacks above the other panels below 860px (see Unlock.tsx's grid), it does
// not disappear -- confirmed against the prototype's own media query, which
// contradicts the written spec's "hidden entirely" phrasing in §3.2.
const stack = [
  { name: 'Dharitri L1', description: 'Settlement & consensus' },
  { name: 'DRWA', description: 'Compliance layer' },
  {
    name: 'Solum',
    description: 'MRV — satellite · IoT · soil',
    active: true
  },
  { name: 'DugongPay', description: 'Cross-rail settlement' },
  { name: 'COME', description: 'Stable settlement asset' }
] as const;

export const CanopyLeftPanel = () => {
  return (
    <div
      className='relative flex flex-col justify-between overflow-hidden border-b border-canopy-line px-7 py-9 font-canopySans min-[860px]:min-h-full min-[860px]:border-b-0 min-[860px]:border-r min-[860px]:px-7 min-[860px]:py-14 min-[1280px]:px-9'
      style={{
        background: 'linear-gradient(160deg, #0D1B12 0%, #0A130E 70%)'
      }}
    >
      <div className='relative z-10'>
        <div className='mb-6 font-canopyMono text-[11px] uppercase tracking-[0.14em] text-canopy-offDim'>
          The Stack
        </div>
        <div className='flex flex-col gap-5'>
          {stack.map((item) => (
            <div key={item.name}>
              <div
                className={
                  'active' in item && item.active
                    ? 'text-[14.5px] font-medium text-canopy-gold'
                    : 'text-[14.5px] font-medium text-canopy-off'
                }
              >
                {item.name}
              </div>
              <div className='mt-0.5 font-canopyMono text-[11.5px] text-canopy-offDim'>
                {item.description}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className='relative z-10 max-w-[340px]'>
        <div className='mb-2.5 font-canopyMono text-[11px] uppercase tracking-[0.14em] text-canopy-gold'>
          Sovereign infrastructure
        </div>
        <h2 className='text-[26px] font-normal leading-[1.3] text-canopy-off'>
          Your keys trace back to ground you can stand on.
        </h2>
      </div>
    </div>
  );
};
