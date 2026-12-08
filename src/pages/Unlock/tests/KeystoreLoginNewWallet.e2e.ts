import { WALLET_SOURCE_ORIGIN } from '__mocks__/data/constants';
import {
  emptyWalletAccount,
  emptyWalletPassword
} from '__mocks__/data/emptyWallet';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import {
  expectLoggedInAddress,
  getByTestIdDeep,
  uploadFile
} from 'utils/testUtils/puppeteer';

describe('New wallet login with keystore test', () => {
  it('should select address and login new wallet with keystore file', async () => {
    await page.goto(`${WALLET_SOURCE_ORIGIN}/logout`, {
      waitUntil: 'domcontentloaded'
    });

    const keystoreProviderBtn = await getByTestIdDeep(
      page,
      DataTestIdsEnum.keystoreProvider
    );

    expect(keystoreProviderBtn).not.toBeNull();
    await keystoreProviderBtn.click();

    const keystoreLoginPanel = await getByTestIdDeep(
      page,
      DataTestIdsEnum.keystoreLoginPanel
    );

    expect(keystoreLoginPanel).not.toBeNull();

    await uploadFile({
      dataTestId: DataTestIdsEnum.walletFile,
      filePath: 'src/__mocks__/data/emptyWallet/emptyWalletKeystore.json'
    });

    const passwordInput = await getByTestIdDeep(
      page,
      DataTestIdsEnum.accessPass
    );

    await passwordInput.type(emptyWalletPassword);
    const submitBtn = await getByTestIdDeep(page, DataTestIdsEnum.submitButton);
    expect(submitBtn).not.toBeNull();
    await submitBtn.click();

    const addressTableItem = await getByTestIdDeep(
      page,
      `check_${emptyWalletAccount.address}`
    );
    expect(addressTableItem).not.toBeNull();
    await addressTableItem.click();

    const confirmBtn = await getByTestIdDeep(page, DataTestIdsEnum.confirmBtn);
    await confirmBtn.click();

    await expectLoggedInAddress({ address: emptyWalletAccount.address });

    expect(page.url()).toMatch(`${WALLET_SOURCE_ORIGIN}/dashboard`);
  });
});
