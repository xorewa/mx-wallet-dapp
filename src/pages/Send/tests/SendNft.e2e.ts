import {
  keystoreAccount,
  pemAccount,
  WALLET_SOURCE_ORIGIN
} from '__mocks__/data';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import {
  changeInputText,
  expectAndSignTransaction,
  expectElementToBeDisabled,
  expectElementToContainText,
  expectInputToHaveValue,
  getByDataTestId,
  loginWithKeystore
} from 'utils/testUtils/puppeteer';

describe('Send NFT tests', () => {
  it('should send NFT successfully', async () => {
    await page.goto(`${WALLET_SOURCE_ORIGIN}/logout`, {
      waitUntil: 'domcontentloaded'
    });

    await loginWithKeystore();
    const sendBtn = await page.waitForSelector(
      getByDataTestId('dashboard-send')
    );
    await sendBtn.click();

    // Real MultiversX wallets have no separate ESDT/NFT type toggle -- a
    // single dropdown lists everything owned, ESDT and NFT together. Select
    // the NFT directly from it instead of a now-removed radio button.
    await page.click('button[aria-haspopup="listbox"]');
    await page.click(getByDataTestId('CHRISTMAS-27d3e2-01'));

    await changeInputText({
      dataTestId: DataTestIdsEnum.receiverInput,
      text: keystoreAccount.address
    });

    await expectElementToContainText({
      dataTestId: DataTestIdsEnum.availableAmount,
      text: 'Available 92 Day One'
    });

    await expectInputToHaveValue({
      dataTestId: DataTestIdsEnum.amountInput,
      value: '92'
    });

    await expectElementToBeDisabled({
      dataTestId: DataTestIdsEnum.amountInput,
      isDisabled: false
    });

    await changeInputText({
      dataTestId: DataTestIdsEnum.amountInput,
      shouldOverride: true,
      text: '1'
    });

    await page.click(getByDataTestId(DataTestIdsEnum.sendFeeToggle));

    await expectInputToHaveValue({
      dataTestId: DataTestIdsEnum.gasLimitInput,
      value: '1,000,000'
    });

    await expectElementToBeDisabled({
      dataTestId: DataTestIdsEnum.gasLimitInput,
      isDisabled: true
    });

    await expectElementToBeDisabled({
      dataTestId: DataTestIdsEnum.dataInput,
      isDisabled: true
    });

    await page.click(getByDataTestId(DataTestIdsEnum.sendBtn));

    await expectElementToContainText({
      dataTestId: DataTestIdsEnum.receiverError,
      text: 'Receiver should be different than current account'
    });

    await changeInputText({
      dataTestId: DataTestIdsEnum.receiverInput,
      shouldOverride: true,
      text: pemAccount.address
    });

    await expectInputToHaveValue({
      dataTestId: DataTestIdsEnum.dataInput,
      value:
        'ESDTNFTTransfer@4348524953544d41532d323764336532@01@01@6e224118d9068ae626878a1cfbebcb6a95a4715db86d1b51e06a04226cf30fd6'
    });

    await page.click(getByDataTestId(DataTestIdsEnum.sendBtn));
    await page.click(getByDataTestId(DataTestIdsEnum.confirmBtn));

    await expectAndSignTransaction([
      {
        amount: '1',
        amountIdentifier: 'CHRISTMAS-27d3e2-01',
        receiverAddress: keystoreAccount.address,
        signerAddress: '@webteam',
        gasPrice: '0.000000001',
        gasLimit: '1.000.000',
        data: 'ESDTNFTTransfer@4348524953544d41532d323764336532@01@01@6e224118d9068ae626878a1cfbebcb6a95a4715db86d1b51e06a04226cf30fd6'
      }
    ]);
  });
});
