import { test, expect } from '@playwright/test';
import { DataTestIdsEnum } from '../../src/localConstants/dataTestIds.enum.ts';
import { RoutesEnum, GlobalDataEnum, LoginFilesEnum } from '../utils/enums.ts';
import { login } from '../utils/login.ts';

test('Sign msg test', async ({ page }) => {
  await page.goto('/unlock');
  await login({ page, file: LoginFilesEnum.keystorePath });
  await page.getByText('Sign Message', { exact: true }).click();
  await page
    .getByPlaceholder('Type the message you want to sign')
    .fill('Test msg');
  await page.getByTestId(DataTestIdsEnum.signMessageBtn).click();
  await expect(
    page.getByText(GlobalDataEnum.decodedMsg.trim(), { exact: true })
  ).toBeVisible();
  const payload = page.getByTestId('signaturePayload');
  await expect(payload).toContainText(GlobalDataEnum.encodedMsg);
  await expect(payload).toContainText(GlobalDataEnum.signature);
  await page.getByRole('button', { name: 'Sign another' }).click();
  await expect(
    page.getByPlaceholder('Type the message you want to sign')
  ).toBeEmpty();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page).toHaveURL(RoutesEnum.dashboard);
  await page.close();
});
