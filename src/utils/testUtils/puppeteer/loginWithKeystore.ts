import {
  DEFAULT_PASSWORD,
  DEFAULT_PAGE_LOAD_DELAY_MS,
  keystoreAccount
} from '__mocks__/data';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import { expectLoggedInAddress } from './expectElementToContainText';
import { getByTestIdDeep } from './getByDataTestIdDeep';
import { sleep } from './sleep';
import { uploadFile } from './uploadFile';

export const loginWithKeystore = async (props?: {
  address?: string;
  filePath?: string;
  parent?: any;
  password?: string;
  skipLoginCheck?: boolean;
}) => {
  const address = props?.address ?? keystoreAccount.address;
  const parent = props?.parent ?? page;
  const password = props?.password ?? DEFAULT_PASSWORD;
  const filePath =
    props?.filePath ?? 'src/__mocks__/data/testKeystoreWallet/account.json';

  // Click the keystoreProvider button in the unlock panel
  const keystoreProviderBtn = await getByTestIdDeep(
    parent,
    DataTestIdsEnum.keystoreProvider
  );

  expect(keystoreProviderBtn).not.toBeNull();
  await keystoreProviderBtn.click();

  // Wait for the keystore login panel to appear
  const keystoreLoginPanel = await getByTestIdDeep(
    parent,
    DataTestIdsEnum.keystoreLoginPanel
  );

  expect(keystoreLoginPanel).not.toBeNull();

  // Upload the keystore file
  await uploadFile({
    dataTestId: DataTestIdsEnum.walletFile,
    filePath,
    parent
  });

  const passwordInput = await getByTestIdDeep(
    parent,
    DataTestIdsEnum.accessPass
  );

  await passwordInput.type(password);
  const submitBtn = await getByTestIdDeep(parent, DataTestIdsEnum.submitButton);
  expect(submitBtn).not.toBeNull();

  await submitBtn.click();
  const addressTableItem = await getByTestIdDeep(parent, `check_${address}`);

  expect(addressTableItem).not.toBeNull();
  await addressTableItem.click();

  const confirmBtn = await getByTestIdDeep(parent, DataTestIdsEnum.confirmBtn);
  await confirmBtn.click();

  if (props?.skipLoginCheck) {
    return;
  }

  await sleep(DEFAULT_PAGE_LOAD_DELAY_MS * 2);

  await expectLoggedInAddress({ parent, address });
};
