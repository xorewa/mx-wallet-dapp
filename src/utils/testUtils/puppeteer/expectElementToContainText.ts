import { getByDataTestId } from './getByDataTestId';
import { getByTestIdDeep } from './getByDataTestIdDeep';

export const getElementTextContent = async ({
  dataTestId,
  parent = page
}: {
  dataTestId: string;
  parent?: typeof page;
}) => {
  const element: any = await parent.waitForSelector(
    getByDataTestId(dataTestId)
  );

  const elementTextContent = await element.getProperty('textContent');

  return elementTextContent.jsonValue();
};

export const expectElementToContainText = async ({
  dataTestId,
  parent = page,
  text
}: {
  dataTestId: string;
  parent?: typeof page;
  text: string;
}) => {
  const textContent = await getElementTextContent({ dataTestId, parent });

  return expect(textContent).toMatch(text);
};

export const expectElementToContainTextDeep = async ({
  dataTestId,
  parent = page,
  text
}: {
  dataTestId: string;
  parent?: typeof page;
  text: string;
}) => {
  const deadline = Date.now() + 5000;
  let elementTextContent = '';
  do {
    const element = await getByTestIdDeep(parent, dataTestId);
    elementTextContent =
      (await element.evaluate((el: HTMLElement) => el.textContent)) || '';
    if (elementTextContent.includes(text)) {
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  } while (Date.now() < deadline);

  return expect(elementTextContent).toMatch(text);
};

// Canopy displays a truncated address, but its title carries the full logged-in
// address. Assert that exact value instead of accepting a matching fragment.
export const expectLoggedInAddress = async ({
  parent = page,
  address
}: {
  parent?: typeof page;
  address: string;
}) => {
  await parent.waitForFunction(
    (expectedAddress) =>
      document
        .querySelector('[data-testid="userAddress"]')
        ?.getAttribute('title') === expectedAddress,
    { timeout: 30000 },
    address
  );
};
