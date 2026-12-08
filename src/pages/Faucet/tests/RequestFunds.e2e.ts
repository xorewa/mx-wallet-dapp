import { DEFAULT_DELAY_MS, WALLET_SOURCE_ORIGIN } from '__mocks__/data';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';

import {
  expectElementToContainText,
  getByDataTestId,
  loginWithPem,
  sleep
} from 'utils/testUtils/puppeteer';

describe('Request funds tests', () => {
  it('should receive 40 WEGLD successfully', async () => {
    await page.goto(`${WALLET_SOURCE_ORIGIN}/logout`, {
      waitUntil: 'domcontentloaded'
    });

    await loginWithPem();
    const requestFundsButton = await page.waitForSelector(
      getByDataTestId('sidebar-faucet')
    );
    expect(requestFundsButton).not.toBeNull();

    await requestFundsButton.click();
    await expectElementToContainText({
      dataTestId: DataTestIdsEnum.modalSubtitle,
      text: '40 SOV'
    });

    const cooldown = await page.waitForFunction(() =>
      document.body.innerText.includes('in 24 hours')
    );
    expect(cooldown).not.toBeNull();

    // Request funds
    await page.click(getByDataTestId(DataTestIdsEnum.requestFundsButton));
    await sleep(DEFAULT_DELAY_MS);

    // Verify success message
    await expectElementToContainText({
      dataTestId: DataTestIdsEnum.faucetSuccessMessage,
      text: '40 SOV have been sent to your address.'
    });
  });
});
