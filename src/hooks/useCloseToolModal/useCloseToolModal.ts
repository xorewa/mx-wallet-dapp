import { useLocation, useNavigate } from 'react-router-dom';
import { RouteNamesEnum } from 'localConstants/routes';

interface BackgroundLocation {
  pathname: string;
  search: string;
  hash: string;
}

export const useCloseToolModal = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const backgroundLocation = (
    location.state as { backgroundLocation?: BackgroundLocation } | null
  )?.backgroundLocation;

  return () => {
    if (backgroundLocation) {
      // Navigate straight back to the stored background path instead of
      // navigate(-1): history-stack depth at this point isn't predictable
      // (e.g. login itself may have pushed/replaced several entries), so
      // relying on "go back one" can land somewhere other than where the
      // modal was actually opened from.
      navigate(
        `${backgroundLocation.pathname}${backgroundLocation.search}${backgroundLocation.hash}`,
        { replace: true }
      );
      return;
    }

    navigate(RouteNamesEnum.dashboard);
  };
};
