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

describe('Register ESDT Token test', () => {
  it('should register an ESDT token from sovereign to testnet successfully', async () => {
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
    // holds (no separate esdt/nft radio) -- open it and pick the same
    // token the old react-select search for "MEX" actually landed on
    // (confirmed against the real mock data and this test's own expected
    // tx payload below, which decodes to "EGLDMEXFL-2ed783"), by its
    // identifier-keyed option testid, same convention as Send's picker.
    await page.click(getByDataTestId(DataTestIdsEnum.registerTokenAssetPicker));
    await page.click(getByDataTestId('EGLDMEXFL-2ed783-04'));
    await page.click(getByDataTestId(DataTestIdsEnum.sendBtn));

    const mainTx = {
      amount: '0.0500',
      receiverAddress: keystoreAccount.address,
      signerAddress: '@webteam',
      gasPrice: '0.000000001',
      gasLimit: '100.000.000',
      data: 'DatarawtextdecimalsmartMultiESDTNFTTransfer@000000000000000000010000000000000000000000000000000000000002ffff@01@45474c442d303030303030@@b1a2bc2ec50000@7265676973746572546f6b656e@45474c444d4558464c2d326564373833@01@45474c444d45584c505374616b65644c4b@326564373833@12'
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
          '7265676973746572546f6b656e@45474c444d4558464c2d326564373833@01@45474c444d45584c505374616b65644c4b@326564373833@12'
      }
    ]);
  });
});
