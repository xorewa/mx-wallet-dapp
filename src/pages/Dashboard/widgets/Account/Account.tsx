import QRCode from 'react-qr-code';

import { useSelector } from 'react-redux';
import { MxLink } from 'components/MxLink';
import {
  useGetAccountInfo,
  FormatAmount,
  CopyButton,
  useGetNetworkConfig
} from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { networkSelector } from 'redux/selectors';

export const Account = () => {
  const { network } = useGetNetworkConfig();
  const { address, account } = useGetAccountInfo();
  const { activeNetwork } = useSelector(networkSelector);
  const { hasRegisterToken } = activeNetwork as any;

  return (
    <div className='rounded-xl bg-neutral-825 p-6 text-neutral-100 sm:text-left'>
      <div className='flex flex-col gap-6 sm:flex-row'>
        <div className='flex grow flex-col gap-4 overflow-hidden'>
          <div className='overflow-hidden text-ellipsis text-xl font-medium xs:text-2xl'>
            Account
          </div>
          <div>
            <div className='text-sm text-neutral-500'>Your address:</div>
            <div
              className='overflow-hidden break-all text-sm'
              data-testid={DataTestIdsEnum.userAddress}
            >
              {address}
              <CopyButton text={address} />
            </div>
          </div>
          <div className='my-1 flex justify-center sm:hidden'>
            <QRCode
              className='rounded-lg border-8 border-white bg-white'
              value={address ?? ''}
              size={200}
              fgColor='#030712'
            />
          </div>
          <div>
            <div className='text-sm text-neutral-500'>Your balance:</div>
            <div className='flex items-center justify-center sm:justify-start'>
              <div className='flex items-center justify-start gap-2 '>
                <span className='text-xl'>
                  <FormatAmount
                    value={account.balance}
                    egldLabel={network.egldLabel}
                    data-testid='balance'
                  />
                </span>
              </div>
            </div>
          </div>
          {hasRegisterToken && (
            <div className='flex flex-row flex-wrap gap-4'>
              <MxLink
                className='inline-block rounded-lg bg-brand px-4 py-2 text-sm text-neutral-900'
                data-testid={DataTestIdsEnum.registerTokenBtn}
                to={RouteNamesEnum.registerToken}
              >
                Register Token
              </MxLink>
            </div>
          )}
        </div>
        <div className='mb-2 hidden justify-center sm:block'>
          <QRCode
            className='rounded-lg border-8 border-white bg-white'
            value={address ?? ''}
            size={120}
            fgColor='#030712'
          />
        </div>
      </div>
    </div>
  );
};
