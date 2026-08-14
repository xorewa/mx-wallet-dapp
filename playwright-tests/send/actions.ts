import { Page } from '@playwright/test';
import { DataTestIdsEnum } from '../../src/localConstants/dataTestIds.enum';

export const completeSendForm = async (page: Page, payload) => {
  await page.getByTestId(DataTestIdsEnum.receiverInput).fill(payload.adress);
  await page.waitForTimeout(500);

  if (payload.amount) {
    await page.getByTestId(DataTestIdsEnum.amountInput).fill(payload.amount);
  }

  // Send is a 3-step wizard now (Transaction Details -> Transaction Summary
  // -> Confirm), matching the real MultiversX wallet -- the first click only
  // advances to the summary step, the second one actually broadcasts.
  await page.getByTestId(DataTestIdsEnum.sendBtn).click();
  await page.getByTestId(DataTestIdsEnum.confirmBtn).click();
};

export const sendAction = async (page: Page, payload) => {
  await completeSendForm(page, payload);
};
