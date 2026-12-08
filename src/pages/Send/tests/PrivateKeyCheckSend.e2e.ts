import {
  DEFAULT_PAGE_LOAD_DELAY_MS,
  keystoreAccount,
  WALLET_SOURCE_ORIGIN
} from '__mocks__/data';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import {
  changeInputText,
  expectAndSignTransaction,
  expectInputToHaveValue,
  getByDataTestId,
  loginWithKeystore,
  sleep,
  waitForUrlToMatch
} from 'utils/testUtils/puppeteer';

describe('Secure refresh and send tests', () => {
  it('requires a fresh keystore unlock after refresh before signing', async () => {
    await page.goto(`${WALLET_SOURCE_ORIGIN}/logout`, {
      waitUntil: 'domcontentloaded'
    });

    await loginWithKeystore();

    const sendBtn = await page.waitForSelector(
      getByDataTestId('dashboard-send')
    );

    await sendBtn.click();
    await sleep(DEFAULT_PAGE_LOAD_DELAY_MS);
    await page.reload({
      waitUntil: 'domcontentloaded'
    });

    // A refresh deliberately discards the in-memory signing key. A fresh
    // file unlock is required rather than password-only recovery.
    await waitForUrlToMatch({
      expectedUrl: `${WALLET_SOURCE_ORIGIN}/unlock`
    });
    expect(
      await page.$(getByDataTestId(DataTestIdsEnum.signNextTransactionBtn))
    ).toBeNull();
    await loginWithKeystore();
    await page.click(getByDataTestId('dashboard-send'));

    await changeInputText({
      dataTestId: DataTestIdsEnum.amountInput,
      shouldOverride: true,
      text: '0'
    });

    await page.click(getByDataTestId(DataTestIdsEnum.sendFeeToggle));
    await changeInputText({
      dataTestId: DataTestIdsEnum.dataInput,
      text: 'Sending empty transaction'
    });

    await changeInputText({
      dataTestId: DataTestIdsEnum.receiverInput,
      text: keystoreAccount.address
    });

    await expectInputToHaveValue({
      dataTestId: DataTestIdsEnum.gasLimitInput,
      value: '87,500'
    });

    await page.click(getByDataTestId(DataTestIdsEnum.sendBtn));
    await page.click(getByDataTestId(DataTestIdsEnum.confirmBtn));

    await expectAndSignTransaction([
      {
        amount: '0',
        receiverAddress: keystoreAccount.address,
        signerAddress: '@webteam',
        gasPrice: '0.000000001',
        gasLimit: '87.500',
        data: 'Sending empty transaction'
      }
    ]);
  });
});
