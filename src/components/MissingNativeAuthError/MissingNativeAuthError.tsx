import { OutputContainer } from '../OutputContainer';

export const MissingNativeAuthError = () => (
  <OutputContainer>
    <div className='flex items-center gap-1'>
      <p>
        Information could
        <span className='ml-1 mr-1 inline-block px-2 py-1 text-sm font-semibold leading-none bg-danger-500 text-white rounded'>
          NOT
        </span>
        be displayed because
        <span className='ml-1 mr-1 inline-block px-2 py-1 text-sm font-semibold leading-none bg-neutral-800 text-neutral-200 rounded'>
          nativeAuth
        </span>
        is not active
      </p>
    </div>
  </OutputContainer>
);
