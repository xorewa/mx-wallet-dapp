import { NFTs as NFTsWidget } from 'pages/Dashboard/widgets/NFTs';
import { AuthRedirectWrapper } from 'wrappers';

export const NFTs = () => (
  <AuthRedirectWrapper>
    <div className='flex w-full flex-col gap-6'>
      <h1 className='text-3xl font-semibold text-neutral-100'>NFTs & SFTs</h1>
      <NFTsWidget capped={false} />
    </div>
  </AuthRedirectWrapper>
);
