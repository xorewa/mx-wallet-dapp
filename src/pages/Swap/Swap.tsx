import { useState, useRef, useEffect } from 'react';

export const Swap = () => {
  const [isLoading, setIsLoading] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // xExchange devnet swap URL
  const swapUrl = 'https://devnet.xexchange.com/swap';

  useEffect(() => {
    // Listen for postMessage from xExchange iframe (address injection)
    const handleMessage = (event: MessageEvent) => {
      // Only accept messages from xExchange
      if (!event.origin.includes('xexchange.com')) return;
      // Handle resize events from iframe
      if (event.data?.type === 'resize' && event.data?.height && iframeRef.current) {
        iframeRef.current.style.height = `${event.data.height}px`;
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <div className='flex flex-col gap-4 p-4'>
      <h2 className='text-xl font-medium text-gray-800'>Swap</h2>

      {isLoading && (
        <div className='flex items-center justify-center rounded-xl bg-white p-12'>
          <div className='h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent' />
        </div>
      )}

      <div className='overflow-hidden rounded-xl bg-white shadow'>
        <iframe
          ref={iframeRef}
          src={swapUrl}
          title='xExchange Swap'
          className='w-full'
          style={{ minHeight: '640px', border: 'none' }}
          onLoad={() => setIsLoading(false)}
          allow='clipboard-read; clipboard-write'
        />
      </div>

      <p className='text-center text-xs text-gray-400'>
        Powered by{' '}
        <a
          href='https://xexchange.com'
          target='_blank'
          rel='noopener noreferrer'
          className='text-blue-500 hover:underline'
        >
          xExchange
        </a>
      </p>
    </div>
  );
};
