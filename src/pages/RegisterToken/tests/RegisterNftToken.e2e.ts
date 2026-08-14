import { keystoreAccount } from '__mocks__/data';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';

import {
  changeInputText,
  expectAndSignTransaction,
  expectInputToHaveValue,
  getByDataTestId
} from 'utils/testUtils/puppeteer';
import { navigateToRegisterTokenPage } from './helpers';

const contractAddress =
  'erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u';

describe('Register NFT Token test', () => {
  it('should register an NFT token from sovereign to testnet successfully', async () => {
    await navigateToRegisterTokenPage();

    await changeInputText({
      dataTestId: DataTestIdsEnum.contractInput,
      shouldOverride: true,
      text: contractAddress
    });

    await expectInputToHaveValue({
      dataTestId: DataTestIdsEnum.contractInput,
      value: contractAddress
    });

    // The picker is now a single merged list of everything this account
    // holds (no separate esdt/nft radio) -- open it and pick the SFT
    // collection by its own ticker-keyed option testid (real mock data:
    // ticker 'sov-SFT-384108', matching this test's own expected tx
    // payload below).
    await page.click(getByDataTestId(DataTestIdsEnum.registerTokenAssetPicker));
    await page.click(getByDataTestId('sov-SFT-384108'));
    await page.click(getByDataTestId(DataTestIdsEnum.sendBtn));

    const mainTx = {
      amount: '0.0500',
      receiverAddress: keystoreAccount.address,
      signerAddress: '@webteam',
      gasPrice: '0.000000001',
      gasLimit: '100.000.000',
      data: 'MultiESDTNFTTransfer@000000000000000000010000000000000000000000000000000000000002ffff@01@45474c442d303030303030@@b1a2bc2ec50000@7265676973746572546f6b656e@736f762d5346542d333834313038@03@534654@534654@'
    };

    await expectAndSignTransaction([
      {
        ...mainTx,
        dataHighlight: '45474c442d303030303030@@b1a2bc2ec50000'
      },
      {
        ...mainTx,
        amount: '0',
        amountLabel: 'Amount',
        receiverLabel: 'App',
        dataHighlight:
          '7265676973746572546f6b656e@736f762d5346542d333834313038@03@534654@534654@'
      }
    ]);
  });
});
