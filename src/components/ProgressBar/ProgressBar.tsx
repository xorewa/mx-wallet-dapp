import { memo } from 'react';

export const ProgressBar = memo(({ progress }: { progress: number }) => (
  <div className='h-1 w-full overflow-hidden rounded-full bg-neutral-800'>
    <div
      className='h-full bg-brand transition-all'
      style={{
        width: `${progress}%`
      }}
    ></div>
  </div>
));
