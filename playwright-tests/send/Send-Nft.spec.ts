import { test } from '@playwright/test';
import { sendAction } from './actions.ts';
import { sendNftData } from './data.ts';
import { DataTestIdsEnum } from '../../src/localConstants/dataTestIds.enum.ts';
import { LoginFilesEnum } from '../utils/enums.ts';
import { handlePopup } from '../utils/handlePopup.ts';
import { login } from '../utils/login.ts';

test('Positive Send Nft', async ({ page }) => {
  await page.goto('/unlock');
  await login({ page, file: LoginFilesEnum.keystorePath2 });
  await page.getByTestId(DataTestIdsEnum.sendBtn).click();

  // Real MultiversX wallets have no separate ESDT/NFT type toggle -- a
  // single dropdown lists everything owned, ESDT and NFT together. This
  // used to click a now-removed radio to switch to NFT mode, which
  // auto-selected keystorePath2's first owned NFT. Selecting from the
  // dropdown needs that NFT's actual name/ticker on live devnet, which
  // isn't recorded anywhere in this test suite (unlike the puppeteer e2e
  // suite's MSW-mocked "Day One") -- fill in the real value before relying
  // on this test again.
  await page.locator('#send-token-select').click();
  await page.keyboard.type('TODO_REPLACE_WITH_OWNED_NFT_NAME');
  await page.keyboard.press('Enter');

  await sendAction(page, sendNftData);
  await handlePopup(page, () =>
    page
      .getByTestId(DataTestIdsEnum.transactionDetailsToastBody)
      .getByRole('link')
      .nth(1)
      .click()
  );
  await page.close();
});
