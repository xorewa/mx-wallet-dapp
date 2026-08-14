import { memo } from 'react';

export const ProgressBar = memo(({ progress }: { progress: number }) => (
  <div className='h-1 w-full overflow-hidden rounded-full bg-canopy-bg3'>
    <div
      className='h-full bg-canopy-forest transition-all'
      style={{
        width: `${progress}%`
      }}
    ></div>
  </div>
));
