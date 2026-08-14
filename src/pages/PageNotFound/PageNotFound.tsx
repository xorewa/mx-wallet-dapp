import { faCompass } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useLocation, useNavigate } from 'react-router-dom';
import { MxLink } from 'components/MxLink';
import { RouteNamesEnum } from 'localConstants/routes';

export const PageNotFound = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <div className='flex h-[calc(100vh-200px)] w-full items-center justify-center font-canopySans'>
      <div className='w-full max-w-[420px] rounded-[14px] border border-canopy-line bg-canopy-bg2 p-7 text-center'>
        <div className='mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-full bg-canopy-bg3 text-canopy-offDim'>
          <FontAwesomeIcon icon={faCompass} className='h-[17px] w-[17px]' />
        </div>
        <h2 className='mb-1.5 text-[17px] font-medium text-canopy-off'>
          That page doesn&apos;t exist
        </h2>
        <p className='mb-[18px] font-canopyMono text-[12.5px] text-canopy-offDim'>
          {pathname}
        </p>
        <div className='flex justify-center gap-2.5'>
          <button
            type='button'
            onClick={() => navigate(-1)}
            className='rounded-[8px] border border-canopy-lineStrong bg-transparent px-4 py-2.5 text-sm font-medium text-canopy-off hover:bg-canopy-bg3'
          >
            Go back
          </button>
          <MxLink
            className='rounded-[8px] bg-brand px-4 py-2.5 text-sm font-semibold text-neutral-900 hover:opacity-90'
            to={RouteNamesEnum.dashboard}
          >
            Dashboard
          </MxLink>
        </div>
      </div>
    </div>
  );
};
