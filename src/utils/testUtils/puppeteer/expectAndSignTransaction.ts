import BigNumber from 'bignumber.js';
import type { Page as PuppeteerPage } from 'puppeteer';
import { WALLET_SOURCE_ORIGIN } from '__mocks__/data';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import { expectElementToContainTextDeep } from './expectElementToContainText';
import { getByTestIdDeep } from './getByDataTestIdDeep';

interface ISignTransactionInfo {
  amount: string;
  amountLabel?: string;
  amountIdentifier?: string;
  receiverLabel?: string;
  requestOrigin?: string;
  receiverAddress: string;
  signerAddress: string;
  gasPrice: string;
  gasLimit: string;
  data: string;
  dataHighlight?: string;
  action?: string;
}
// Pager and tab transitions are asynchronous in the SDK web component.
// Never click an already-active tab; use the locator's stable bounds for
// tab changes and verify the selected tab as well as its rendered content.
// Only non-mutating tab selection can be retried, never a signing action.
const selectSigningTab = async (
  tab: 'overview' | 'advanced',
  expectedContentId: string
) => {
  const browserPage = page as unknown as PuppeteerPage;
  const tabId = `${DataTestIdsEnum.signTransactionsTab}-${tab}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const element = await getByTestIdDeep(page, tabId);
    const selected = await element.evaluate((el: HTMLElement) =>
      el.classList.contains('sign-transactions-tab-active')
    );
    if (!selected) {
      await browserPage.locator(`pierce/[data-testid="${tabId}"]`).click();
    }
    try {
      await getByTestIdDeep(page, expectedContentId, 5000);
      const active = await getByTestIdDeep(page, tabId);
      const isActive = await active.evaluate((el: HTMLElement) =>
        el.classList.contains('sign-transactions-tab-active')
      );
      if (isActive) {
        return;
      }
    } catch (error) {
      if (attempt === 2) {
        throw error;
      }
    }
  }
  throw new Error(`Signing panel did not select the ${tab} tab`);
};

export const expectAndSignTransaction = async (
  transactionsInfo: ISignTransactionInfo[],
  isHook?: boolean
) => {
  for (const [index, info] of transactionsInfo.entries()) {
    if (transactionsInfo.length > 1) {
      await expectElementToContainTextDeep({
        dataTestId: DataTestIdsEnum.signTransactionsHeaderPagerText,
        text: `Transaction${index + 1}of${transactionsInfo.length}`
      });
    }

    const {
      amount,
      amountLabel = 'Send',
      amountIdentifier = 'SOV',
      receiverLabel = 'To',
      requestOrigin = WALLET_SOURCE_ORIGIN,
      receiverAddress,
      signerAddress,
      gasPrice,
      gasLimit,
      data,
      dataHighlight,
      action
    } = info;

    await selectSigningTab(
      'overview',
      DataTestIdsEnum.signTransactionsOverviewAmountRow
    );

    await expectElementToContainTextDeep({
      dataTestId: DataTestIdsEnum.signTransactionsHeaderOrigin,
      text: `Request from${requestOrigin}`
    });

    await expectElementToContainTextDeep({
      dataTestId: DataTestIdsEnum.signTransactionsOverviewAmountRow,
      text: amountLabel
    });
    const amountValue = await getByTestIdDeep(
      page,
      'signTransactionsOverviewAmountValue'
    );
    const [displayedAmount, displayedIdentifier] = await amountValue.evaluate(
      (element: HTMLElement) =>
        Array.from(element.querySelectorAll('span'), (span) => span.textContent)
    );
    expect(
      new BigNumber(String(displayedAmount).replace(/,/g, '')).toFixed()
    ).toBe(new BigNumber(amount).toFixed());
    expect(displayedIdentifier).toBe(amountIdentifier);

    await expectElementToContainTextDeep({
      dataTestId: DataTestIdsEnum.signTransactionsOverviewInteractorRow,
      text: `${receiverLabel}${receiverAddress}`
    });

    if (action) {
      await expectElementToContainTextDeep({
        dataTestId: DataTestIdsEnum.signTransactionsOverviewActionRow,
        text: action
      });
    }

    await expectElementToContainTextDeep({
      dataTestId: DataTestIdsEnum.signTransactionsFooterIdentity,
      text: `Sign with${signerAddress}`
    });

    await selectSigningTab(
      'advanced',
      DataTestIdsEnum.signTransactionsAdvancedGasPrice
    );

    await expectElementToContainTextDeep({
      dataTestId: DataTestIdsEnum.signTransactionsAdvancedGasPrice,
      text: `Gas Price${gasPrice} SOV`
    });

    const gasLimitElement = await getByTestIdDeep(
      page,
      DataTestIdsEnum.signTransactionsAdvancedGasLimit
    );
    const displayedGasLimit = await gasLimitElement.evaluate(
      (el: HTMLElement) => el.textContent
    );
    expect(String(displayedGasLimit).replace(/[.,\s]/g, '')).toBe(
      `GasLimit${gasLimit.replace(/[.,\s]/g, '')}`
    );

    await expectElementToContainTextDeep({
      dataTestId: DataTestIdsEnum.signTransactionsAdvancedData,
      text: data
    });

    if (dataHighlight) {
      await expectElementToContainTextDeep({
        dataTestId: DataTestIdsEnum.signTransactionsAdvancedDataHighlight,
        text: dataHighlight
      });
    }

    const signNextTransactionBtn = await getByTestIdDeep(
      page,
      DataTestIdsEnum.signNextTransactionBtn
    );

    await signNextTransactionBtn.click();
  }

  if (isHook) {
    return;
  }

  // The current UI reports the actual tracker result in the tool modal.
  // A pending toast is not evidence of a successful transaction.
  const successMessage = new URL(page.url()).pathname.includes('issue-token')
    ? 'Token created! It will show up in Tokens once confirmed on-chain.'
    : new URL(page.url()).pathname.includes('register-token')
    ? 'Token registered! It will show up once confirmed on-chain.'
    : 'Sent! Your transaction is now processing on-chain.';
  await page.waitForFunction(
    (message) => document.body.innerText.includes(message),
    { timeout: 30000 },
    successMessage
  );
};
