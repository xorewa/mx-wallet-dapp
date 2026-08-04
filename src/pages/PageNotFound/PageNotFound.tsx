import { faSearch } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useLocation } from 'react-router-dom';

export const PageNotFound = () => {
  const { pathname } = useLocation();

  return (
    <div className='flex flex-col w-full  max-w-prose h-[calc(100vh-200px)] justify-center items-center'>
      <div className='flex flex-col p-6 items-center justify-center gap-2 rounded-xl bg-neutral-825 w-full'>
        <FontAwesomeIcon
          icon={faSearch}
          className='fa-3x mb-2 text-neutral-200'
        />

        <div className='flex flex-col items-center'>
          <h4 className='mt-3 text-xl text-neutral-100'>Page not found</h4>
          <span className='text-lg text-neutral-500'>{pathname}</span>
        </div>
      </div>
    </div>
  );
};
