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
      className='rounded-low bg-neutral-800 px-4 py-2.5 text-sm font-semibold text-neutral-200 hover:bg-neutral-700'
      onClick={download}
    >
      Download keystore file again
    </Button>
  );
};
