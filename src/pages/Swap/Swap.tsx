import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { networkSelector } from 'redux/selectors';

export const Swap = () => {
  const { activeNetwork } = useSelector(networkSelector);
  const [isLoading, setIsLoading] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!activeNetwork.swapUrl) {
      return;
    }

    // Exact-origin match against the same trusted config value the iframe's
    // src is built from -- a substring check (event.origin.includes(...))
    // would also accept e.g. https://xexchange.com.attacker.io.
    const swapOrigin = new URL(activeNetwork.swapUrl).origin;

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== swapOrigin) {
        return;
      }
      if (
        event.data?.type === 'resize' &&
        event.data?.height &&
        iframeRef.current
      ) {
        iframeRef.current.style.height = `${event.data.height}px`;
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [activeNetwork.swapUrl]);

  if (!activeNetwork.swapUrl) {
    return (
      <div className='flex flex-col items-center gap-4 p-8 text-center'>
        <p className='text-sm text-neutral-400'>
          Swap isn&apos;t available on this network yet.
        </p>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-4'>
      {isLoading && (
        <div className='flex items-center justify-center rounded-medium bg-neutral-950 p-12'>
          <div className='h-8 w-8 animate-spin rounded-full border-4 border-brand border-t-transparent' />
        </div>
      )}

      <div
        className='overflow-hidden rounded-medium bg-neutral-950'
        style={{ display: isLoading ? 'none' : 'block' }}
      >
        <iframe
          ref={iframeRef}
          src={activeNetwork.swapUrl}
          title='xExchange Swap'
          className='w-full'
          style={{ minHeight: '640px', border: 'none' }}
          onLoad={() => setIsLoading(false)}
          allow='clipboard-read; clipboard-write'
        />
      </div>

      <p className='text-center text-xs text-neutral-500'>
        Powered by{' '}
        <a
          href='https://xexchange.com'
          target='_blank'
          rel='noopener noreferrer'
          className='text-brand hover:underline'
        >
          xExchange
        </a>
      </p>
    </div>
  );
};
