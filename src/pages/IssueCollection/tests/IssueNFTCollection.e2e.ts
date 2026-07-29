import { WALLET_SOURCE_ORIGIN } from '__mocks__/data';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import {
  changeInputText,
  expectAndSignTransaction,
  getByDataTestId
} from 'utils/testUtils/puppeteer';
import { navigateToIssueCollectionPage } from './helpers';

describe('Issue NFT Collection test', () => {
  it('should create a new NFT collection successfully', async () => {
    await navigateToIssueCollectionPage();
    await expect(page.url()).toEqual(
      `${WALLET_SOURCE_ORIGIN}/issue-collection`
    );
    await changeInputText({
      dataTestId: DataTestIdsEnum.tokenNameInput,
      shouldOverride: true,
      text: 'TESTCOLLECTION'
    });

    await changeInputText({
      dataTestId: DataTestIdsEnum.tokenTickerInput,
      shouldOverride: true,
      text: 'TEST'
    });

    await page.click(getByDataTestId(DataTestIdsEnum.issueCollectionBtn));
    await expectAndSignTransaction([
      {
        amount: '0.0500',
        receiverAddress:
          'erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u',
        signerAddress: '@webteam',
        gasPrice: '0.000000001',
        gasLimit: '60.521.000',
        data: 'issueNonFungible@54455354434f4c4c454354494f4e@54455354@63616e467265657a65@66616c7365@63616e57697065@66616c7365@63616e5061757365@66616c7365@63616e5472616e736665724e4654437265617465526f6c65@66616c7365@63616e4368616e67654f776e6572@66616c7365@63616e55706772616465@74727565@63616e4164645370656369616c526f6c6573@74727565'
      }
    ]);
  });
});
