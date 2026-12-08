import type { Page as PuppeteerPage } from 'puppeteer';
import { keystoreAccount, WALLET_SOURCE_ORIGIN } from '__mocks__/data';
import {
  expectElementToContainTextDeep,
  loginWithKeystore,
  waitForUrlToMatch
} from 'utils/testUtils/puppeteer';

describe('Cancel sign transaction test', () => {
  it('should cancel sign MultiESDTNFTTransfer transactions successfully', async () => {
    await page.goto(
      `${WALLET_SOURCE_ORIGIN}/hook/sign?nonce%5B0%5D=786&value%5B0%5D=0&receiver%5B0%5D=${keystoreAccount.address}&sender%5B0%5D=${keystoreAccount.address}&gasPrice%5B0%5D=1000000000&gasLimit%5B0%5D=7000000&data%5B0%5D=MultiESDTNFTTransfer%40000000000000000005006704c51b25a956ddbc643189ba7945b413890d4f0fd6%4002%40444d452d626465326238%4001%4001%40444d452d626465326238%4001%4001%406e6674446973747269627574696f6e%40ee62513ef30aede25b3366b6e3219ee18084026f36d6105299ee9963b1338f09%40ee62513ef30aede25b3366b6e3219ee18084026f36d6105299ee9963b1338f09&chainID%5B0%5D=S&version%5B0%5D=1&callbackUrl=https://devnet.xexchange.com`,
      {
        waitUntil: 'domcontentloaded'
      }
    );

    await loginWithKeystore({
      skipLoginCheck: true
    });

    // Wait for the requested NFT transfer to be rendered before cancelling.
    await expectElementToContainTextDeep({
      dataTestId: 'signTransactionsOverviewAmountValue',
      text: '1DME-bde2b8-01'
    });
    // SDK UI renders a shadow-DOM button inside a custom-element host.
    // Click the real button only once Puppeteer's locator sees stable bounds
    // and an enabled control, not a coordinate on the animating host.
    const browserPage = page as unknown as PuppeteerPage;
    await browserPage
      .locator(() => {
        const findCancel = (
          root: Document | ShadowRoot
        ): HTMLButtonElement | null => {
          const host = root.querySelector('[data-testid="signCancelBtn"]');
          const button =
            host instanceof HTMLButtonElement
              ? host
              : host?.shadowRoot?.querySelector('button');
          if (button) {
            return button;
          }
          for (const element of root.querySelectorAll('*')) {
            if (element.shadowRoot) {
              const nested = findCancel(element.shadowRoot);
              if (nested) {
                return nested;
              }
            }
          }
          return null;
        };
        // The locator polls until the function returns an element.
        return findCancel(document) as HTMLButtonElement;
      })
      .click();

    const expectedUrl = `https://devnet.xexchange.com/?address=${keystoreAccount.address}&status=cancelled`;
    await waitForUrlToMatch({ expectedUrl });
  });
});
