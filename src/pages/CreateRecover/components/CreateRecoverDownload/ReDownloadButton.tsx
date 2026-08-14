import { Button } from 'components/Button';
import { downloadFile } from '../../helpers';

export interface ReDownloadButtonPropsType extends React.PropsWithChildren {
  keystoreString: string;
  address: string;
}

export const ReDownloadButton = ({
  keystoreString,
  address
}: ReDownloadButtonPropsType) => {
  const download = () => {
    downloadFile({ data: keystoreString, name: address, fileType: 'json' });
  };

  return (
    <Button
      className='rounded-low border border-canopy-lineStrong px-4 py-2.5 text-sm font-semibold text-canopy-off hover:bg-canopy-bg3'
      onClick={download}
    >
      Download keystore file again
    </Button>
  );
};
