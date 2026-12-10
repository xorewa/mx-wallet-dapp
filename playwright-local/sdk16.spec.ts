import { randomBytes } from 'node:crypto';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import {
  Address,
  BLS,
  Mnemonic,
  Message,
  MessageComputer,
  UserPem,
  UserSecretKey,
  UserWallet,
  Transaction,
  TransactionComputer,
  UserVerifier,
  ValidatorPEM,
  ValidatorSecretKey
} from '@multiversx/sdk-core';
import {
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
  type WebAuthnCredential
} from '@simplewebauthn/server';
import { dappConfig } from '../src/__mocks__/data/dappConfig';
import { networkConfig } from '../src/__mocks__/data/networkConfig';

const submitted = new WeakMap<BrowserContext, Transaction[]>();
const faucetRequests = new WeakMap<
  BrowserContext,
  { address: string; valid: boolean }[]
>();

async function isolateNetwork(context: BrowserContext) {
  const transactions: Transaction[] = [];
  submitted.set(context, transactions);
  const funding: { address: string; valid: boolean }[] = [];
  faucetRequests.set(context, funding);
  // Serve the built UI locally and answer only known read-only API calls.
  // All other traffic, including transactions and external navigation, is blocked.
  const tokens = [
    {
      type: 'FungibleESDT',
      identifier: 'LOCAL-abcdef',
      name: 'LocalToken',
      ticker: 'LOCAL',
      decimals: 2,
      balance: '100000'
    },
    {
      type: 'FungibleESDT',
      identifier: 'PAUSED-abcdef',
      name: 'PausedToken',
      ticker: 'PAUSED',
      decimals: 2,
      balance: '100000',
      drwa: { regulated: true, globalPause: true }
    }
  ];
  const nfts = [
    {
      identifier: 'LOCALNFT-abcdef-01',
      collection: 'LOCALNFT-abcdef',
      nonce: 1,
      type: 'NonFungibleESDT',
      name: 'Local NFT',
      balance: '1',
      ticker: 'LOCALNFT',
      attributes: '',
      uris: [],
      media: []
    }
  ];
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (
      url.origin === 'https://callback.invalid' &&
      route.request().isNavigationRequest()
    ) {
      return route.fulfill({
        contentType: 'text/html',
        body: '<html>Offline callback fixture</html>'
      });
    }
    if (url.origin === 'https://localhost:3005') {
      return route.continue();
    }
    if (route.request().method() === 'POST' && url.pathname === '/faucet') {
      // Check the exact Native Auth message from the real Wallet client,
      // without logging the bearer token or retaining it in the test.
      let address = '';
      let valid = false;
      try {
        const authorization =
          (await route.request().allHeaders()).authorization ?? '';
        const [encodedAddress, encodedBody, signature] = authorization
          .replace(/^Bearer /i, '')
          .split('.');
        address = Buffer.from(encodedAddress, 'base64url').toString();
        const body = Buffer.from(encodedBody, 'base64url').toString();
        const [encodedOrigin, blockHash] = body.split('.');
        const origin = Buffer.from(encodedOrigin, 'base64url').toString();
        valid =
          origin === 'https://localhost:3005' &&
          blockHash === '0'.repeat(64) &&
          (await UserVerifier.fromAddress(
            Address.newFromBech32(address)
          ).verify(
            new MessageComputer().computeBytesForVerifying(
              new Message({
                address: Address.newFromBech32(address),
                data: Buffer.from(address + body)
              })
            ),
            Buffer.from(signature, 'hex')
          ));
      } catch {
        valid = false;
      }
      funding.push({ address, valid });
      return route.fulfill({
        status: valid ? (funding.length === 1 ? 201 : 429) : 403,
        json:
          valid && funding.length === 1
            ? { status: 'success' }
            : { remainingSeconds: 3600, message: 'Cooldown' },
        headers: { 'access-control-allow-origin': '*' }
      });
    }
    if (
      route.request().method() === 'POST' &&
      url.pathname === '/transactions'
    ) {
      // The actual signed transaction is captured by Playwright, never sent
      // anywhere. All other mutating HTTP calls remain blocked.
      const body = route.request().postDataJSON();
      transactions.push(Transaction.newFromPlainObject(body));
      return route.fulfill({
        json: { txHash: 'b'.repeat(64) },
        headers: { 'access-control-allow-origin': '*' }
      });
    }
    if (route.request().method() !== 'GET') {
      return route.abort();
    }
    let data: unknown;
    const endpoint = url.pathname;
    const account = endpoint.match(/^\/accounts\/(erd1[a-z0-9]+)$/);
    if (endpoint === '/dapp/config') {
      data = {
        ...dappConfig,
        id: 'devnet',
        name: 'Devnet',
        chainId: 'D',
        egldLabel: 'xEGLD',
        apiAddress: url.origin
      };
    } else if (endpoint === '/economics') {
      data = { price: 1 };
    } else if (endpoint === '/websocket/config') {
      data = { url: 'websocket.invalid' };
    } else if (endpoint === '/network/config') {
      data = networkConfig;
    } else if (account) {
      data = {
        address: account[1],
        balance: '5000000000000000000000',
        nonce: 0,
        shard: 1,
        txCount: 0,
        scrCount: 0,
        timestamp: 0,
        developerReward: '0'
      };
    } else if (/^\/accounts\/erd1[a-z0-9]+\/keys$/.test(endpoint)) {
      data = [];
    } else if (/^\/accounts\/erd1[a-z0-9]+\/stake$/.test(endpoint)) {
      data = { totalStaked: '0', unstakedTokens: [] };
    } else if (endpoint === '/accounts') {
      data = [];
    } else if (endpoint === '/faucet/settings') {
      data = { amount: '40000000000000000000', recaptchaBypass: true };
    } else if (endpoint === '/blocks/latest') {
      data = [{ hash: '0'.repeat(64) }];
    } else if (endpoint === '/blocks') {
      data = [{ hash: '0'.repeat(64) }];
    } else if (/^\/accounts\/erd1[a-z0-9]+\/tokens$/.test(endpoint)) {
      data = tokens;
    } else if (/^\/accounts\/erd1[a-z0-9]+\/nfts$/.test(endpoint)) {
      data = nfts;
    } else if (endpoint.startsWith('/tokens/')) {
      data = tokens.find((token) => endpoint === `/tokens/${token.identifier}`);
    } else if (endpoint.startsWith('/nfts/')) {
      data = nfts.find((nft) => endpoint === `/nfts/${nft.identifier}`);
    } else if (endpoint === '/transactions' && url.searchParams.has('hashes')) {
      const hash = 'b'.repeat(64);
      data = url.searchParams.get('hashes')?.split(',').includes(hash)
        ? transactions.map((tx) => ({
            ...tx.toPlainObject(),
            txHash: hash,
            status: 'success',
            results: []
          }))
        : [];
    } else if (
      /\/(tokens|nfts|transactions|nodes|providers|collections|stake|delegation|roles)(\/|$)/.test(
        endpoint
      )
    ) {
      data = [];
    } else if (endpoint === '/stats') {
      data = { accounts: 1, transactions: 0, refreshRate: 6000, price: 1 };
    } else {
      return route.abort();
    }
    if (data === undefined) {
      return route.fulfill({ status: 404, json: { error: 'Unknown fixture' } });
    }
    await route.fulfill({
      json: data,
      headers: { 'access-control-allow-origin': '*' }
    });
  });
  await context.routeWebSocket('**/*', (socket) => socket.close());
}

async function loginPem(
  page: Page,
  path = '/unlock',
  landing = /\/dashboard$/
) {
  const key = UserSecretKey.generate();
  const address = key.generatePublicKey().toAddress().toBech32();
  await page.goto(path);
  await page.getByTestId('pemProvider').click();
  await page.getByTestId('walletFile').setInputFiles({
    name: 'synthetic-test.pem',
    mimeType: 'text/plain',
    buffer: Buffer.from(new UserPem(address, key).toText())
  });
  await page.getByTestId('submitButton').click();
  await expect(page).toHaveURL(landing);
  await expect(page.getByTestId('userAddress')).toHaveAttribute(
    'title',
    address
  );
  return address;
}
test.beforeEach(async ({ context }) => isolateNetwork(context));

test('PEM unlock, sign and verify a message using SDK 16', async ({ page }) => {
  const address = await loginPem(page);
  await page.getByText('Sign Message', { exact: true }).click();
  await page
    .getByPlaceholder('Type the message you want to sign')
    .fill('SDK 16 offline regression');
  await page.getByTestId('signMessageBtn').click();
  await expect(page.getByText('Signed', { exact: true })).toBeVisible();
  const payload = await page.getByTestId('signaturePayload').textContent();
  expect(payload).toBeTruthy();
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await page
    .getByPlaceholder('Paste the signature payload here')
    .fill(payload!);
  await page
    .getByRole('button', { name: 'Verify', exact: true })
    .last()
    .click();
  await expect(page.getByText('Signature is valid')).toBeVisible();
  await expect(page.getByText(address, { exact: true })).toBeVisible();
});

test('mnemonic keystore derives and selects the intended account', async ({
  page
}) => {
  const mnemonic = Mnemonic.generate();
  const password = 'local-test-only';
  const address = mnemonic
    .deriveKey(1)
    .generatePublicKey()
    .toAddress()
    .toBech32();
  const wallet = UserWallet.fromMnemonic({
    mnemonic: mnemonic.toString(),
    password
  });
  await page.goto('/unlock');
  await page.getByTestId('keystoreProvider').click();
  await page.getByTestId('walletFile').setInputFiles({
    name: 'synthetic-test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(wallet.toJSON()))
  });
  await page.getByTestId('accessPass').fill(password);
  await page.getByTestId('submitButton').click();
  await page.getByTestId(`check_${address}`).click();
  await page.getByTestId('confirmBtn').click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByTestId('userAddress')).toHaveAttribute(
    'title',
    address
  );
});

test('browser loads validator WASM and parses a valid synthetic PEM', async ({
  page
}) => {
  await loginPem(page);
  await page.getByText('Validator Dashboard', { exact: true }).click();
  await page.getByRole('button', { name: 'Add nodes' }).click();
  await BLS.initIfNecessary();
  const scalar = new BLS.bls.SecretKey();
  scalar.setByCSPRNG();
  const key = new ValidatorSecretKey(scalar.serialize());
  const pem = new ValidatorPEM(key.generatePublicKey().hex(), key);
  await page.getByTestId('addNodesKeysFile').setInputFiles({
    name: 'synthetic-validator.pem',
    mimeType: 'text/plain',
    buffer: Buffer.from(pem.toText())
  });
  await expect(page.getByText(/1 node\(s\) found/)).toBeVisible();
});

test('native transfer reviews and broadcasts exact signed fields only to the mock', async ({
  page,
  context
}) => {
  const sender = await loginPem(page);
  const receiver = UserSecretKey.generate()
    .generatePublicKey()
    .toAddress()
    .toBech32();
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await page.getByTestId('receiverInput').fill(receiver);
  await page.getByTestId('amountInput').fill('1.25');
  await page.getByTestId('sendBtn').click();
  await expect(page.getByTestId('confirmReceiver')).toHaveText(receiver);
  await expect(page.getByTestId('confirmAmount')).toContainText('1.25');
  await page.getByTestId('confirmBtn').click();
  await page.getByRole('button', { name: 'Sign', exact: true }).click();
  await expect
    .poll(() => submitted.get(context)?.length, { timeout: 10000 })
    .toBe(1);
  const tx = submitted.get(context)![0];
  expect(tx.sender.toBech32()).toBe(sender);
  expect(tx.receiver.toBech32()).toBe(receiver);
  expect(tx.value).toBe(1250000000000000000n);
  expect(tx.nonce).toBe(0n);
  expect(
    await UserVerifier.fromAddress(tx.sender).verify(
      new TransactionComputer().computeBytesForVerifying(tx),
      tx.signature
    )
  ).toBe(true);
  await expect(
    page.getByText('Sent! Your transaction is now processing on-chain.')
  ).toBeVisible({ timeout: 15000 });
});

for (const asset of [
  { id: 'LOCAL-abcdef', nft: false, amount: '2.5' },
  { id: 'LOCALNFT-abcdef-01', nft: true, amount: '1' }
]) {
  test(`ordinary ${
    asset.nft ? 'NFT' : 'ESDT'
  } transfer preserves payload and signature`, async ({ page, context }) => {
    const sender = await loginPem(page);
    const receiver = UserSecretKey.generate()
      .generatePublicKey()
      .toAddress()
      .toBech32();
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await page.locator('button[aria-haspopup="listbox"]').click();
    await page.getByTestId(asset.id).click();
    await page.getByTestId('receiverInput').fill(receiver);
    if (asset.nft) {
      await expect(page.getByTestId('amountInput')).toHaveValue('1');
      await expect(page.getByTestId('amountInput')).toBeDisabled();
    } else {
      await page.getByTestId('amountInput').fill(asset.amount);
    }
    await page.getByTestId('sendBtn').click();
    await expect(page.getByTestId('confirmReceiver')).toHaveText(receiver);
    await expect(page.getByTestId('confirmAmount')).toContainText(asset.amount);
    await page.getByTestId('confirmBtn').click();
    const signingAmount = page.getByTestId(
      'signTransactionsOverviewAmountValue'
    );
    await expect(signingAmount).toContainText(asset.id);
    await expect(signingAmount.locator('span').first()).toHaveText(
      asset.amount
    );
    await page.getByRole('button', { name: 'Sign', exact: true }).click();
    await expect
      .poll(() => submitted.get(context)?.length, { timeout: 10000 })
      .toBe(1);
    const tx = submitted.get(context)![0];
    expect(tx.sender.toBech32()).toBe(sender);
    expect(tx.receiver.toBech32()).toBe(asset.nft ? sender : receiver);
    expect(tx.value).toBe(0n);
    const payload = asset.nft
      ? `ESDTNFTTransfer@${Buffer.from('LOCALNFT-abcdef').toString(
          'hex'
        )}@01@01@${Address.newFromBech32(receiver).toHex()}`
      : `ESDTTransfer@${Buffer.from(asset.id).toString('hex')}@fa`;
    expect(Buffer.from(tx.data).toString()).toBe(payload);
    expect(
      await UserVerifier.fromAddress(tx.sender).verify(
        new TransactionComputer().computeBytesForVerifying(tx),
        tx.signature
      )
    ).toBe(true);
  });
}

test('globally paused DRWA token remains blocked in the send form', async ({
  page,
  context
}) => {
  await loginPem(page);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.getByTestId('PAUSED-abcdef').click();
  await page
    .getByTestId('receiverInput')
    .fill(UserSecretKey.generate().generatePublicKey().toAddress().toBech32());
  await page.getByTestId('amountInput').fill('1');
  await expect(
    page.getByText(/globally paused by its compliance policy/)
  ).toBeVisible();
  await expect(page.getByTestId('sendBtn')).toBeDisabled();
  expect(submitted.get(context)).toHaveLength(0);
});

test('owned regulated fungible and NFTv2 assets are visible, but regulated collections are absent from issuance', async ({
  page,
  context
}) => {
  await loginPem(page);
  await context.route('**/accounts/*/nfts**', (route) =>
    route.fulfill({
      json: [
        {
          identifier: 'RWA-abcdef-01',
          collection: 'RWA-abcdef',
          nonce: 1,
          type: 'NonFungibleESDTv2',
          name: 'Regulated NFT fixture',
          ticker: 'RWA',
          balance: '1',
          uris: [],
          media: [],
          drwa: { regulated: true, globalPause: false }
        }
      ],
      headers: { 'access-control-allow-origin': '*' }
    })
  );
  await context.route('**/roles/collections**', (route) =>
    route.fulfill({
      json: [
        {
          collection: 'ART-abcdef',
          name: 'Ordinary collection',
          type: 'NonFungibleESDT'
        },
        {
          collection: 'RWA-abcdef',
          name: 'Regulated collection',
          type: 'NonFungibleESDTv2',
          drwa: { regulated: true, globalPause: false }
        }
      ],
      headers: { 'access-control-allow-origin': '*' }
    })
  );
  await page.locator('a[href="/tokens"]:visible').first().click();
  await expect(page.getByRole('button', { name: /DRWA/ })).toBeVisible();
  await page.getByRole('button', { name: /DRWA/ }).click();
  await expect(page.getByText('PAUSED', { exact: true })).toBeVisible();
  await page.locator('a[href="/nfts"]:visible').first().click();
  await page.getByRole('button', { name: 'NFT', exact: true }).click();
  await page
    .getByRole('button', { name: 'View details for RWA-abcdef-01' })
    .click();
  await expect(
    page.getByRole('dialog').getByText('Regulated NFT fixture')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Close NFT details' }).click();
  await page.getByTestId('issueNftBtn').click();
  await page.getByRole('combobox').click();
  await expect(
    page.getByText('Ordinary collection', { exact: true })
  ).toBeVisible();
  await expect(
    page.getByText('Regulated collection', { exact: true })
  ).toHaveCount(0);
  expect(submitted.get(context)).toHaveLength(0);
});

test('faucet uses an authentic signed Native Auth request and displays cooldown', async ({
  page,
  context
}) => {
  const address = await loginPem(page);
  await page.getByText('Faucet', { exact: true }).click();
  await expect(page.getByTestId('modalSubtitle')).toContainText('40');
  await page.getByTestId('requestFundsButton').click();
  await expect(page.getByTestId('faucetSuccessMessage')).toContainText(
    'have been sent to your address.'
  );
  expect(faucetRequests.get(context)).toEqual([{ address, valid: true }]);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByText('Faucet', { exact: true }).click();
  await page.getByTestId('requestFundsButton').click();
  await expect(page.getByTestId('faucetErrorMessage')).toBeVisible();
  expect(faucetRequests.get(context)).toEqual([
    { address, valid: true },
    { address, valid: true }
  ]);
  expect(submitted.get(context)).toHaveLength(0);
});

for (const cancel of [false, true]) {
  test(`message hook survives login and returns ${
    cancel ? 'cancelled' : 'signed'
  } to an offline callback`, async ({ page }) => {
    const message = 'Local hook regression';
    const address = await loginPem(
      page,
      `/hook/sign-message?message=${encodeURIComponent(
        message
      )}&callbackUrl=${encodeURIComponent('https://callback.invalid/')}`,
      /\/sign-message$/
    );
    await expect(
      page.getByPlaceholder('Type the message you want to sign')
    ).toHaveValue(message);
    await page
      .getByTestId(cancel ? 'cancelSignMessageBtn' : 'signMessageBtn')
      .click();
    await page.waitForURL((url) => url.origin === 'https://callback.invalid');
    const query = new URL(page.url()).searchParams;
    expect(query.get('status')).toBe(cancel ? 'cancelled' : 'signed');
    if (cancel) {
      expect(query.get('address')).toBe(address);
      expect(query.has('signature')).toBe(false);
    } else {
      const signature = Buffer.from(query.get('signature') ?? '', 'hex');
      expect(
        await UserVerifier.fromAddress(Address.newFromBech32(address)).verify(
          new MessageComputer().computeBytesForVerifying(
            new Message({
              address: Address.newFromBech32(address),
              data: Buffer.from(message)
            })
          ),
          signature
        )
      ).toBe(true);
    }
  });
}

test('refresh expires a file-provider session and requires a fresh unlock', async ({
  page,
  context
}) => {
  const key = UserSecretKey.generate();
  const address = key.generatePublicKey().toAddress().toBech32();
  const upload = async () => {
    await page.getByTestId('pemProvider').click();
    await page.getByTestId('walletFile').setInputFiles({
      name: 'synthetic-refresh.pem',
      mimeType: 'text/plain',
      buffer: Buffer.from(new UserPem(address, key).toText())
    });
    await page.getByTestId('submitButton').click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByTestId('userAddress')).toHaveAttribute(
      'title',
      address
    );
  };
  await page.goto('/unlock');
  await upload();
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page).toHaveURL(/\/send$/);
  await page.reload();
  await expect(page).toHaveURL(/\/unlock$/);
  await expect(page.getByTestId('pemProvider')).toBeVisible();
  expect(submitted.get(context)).toHaveLength(0);
  await upload();
});

test('MultiSig connects to a local fixture board and reviews a proposal before wallet signing', async ({
  page,
  context
}) => {
  const sender = await loginPem(page);
  const contract = Address.newFromHex(
    '00000000000000000500' + '01'.repeat(22)
  ).toBech32();
  const proposed = Address.newFromHex('03'.repeat(32)).toBech32();
  const queryNames = new Set<string>();
  await context.route('**/query', async (route) => {
    const request = route.request().postDataJSON();
    if (route.request().method() !== 'POST' || request.scAddress !== contract)
      return route.abort();
    const answers: Record<string, string[]> = {
      getQuorum: ['AQ=='],
      getAllBoardMembers: [
        Address.newFromBech32(sender).getPublicKey().toString('base64')
      ],
      getAllProposers: [],
      userRole: ['Ag=='],
      getPendingActionFullInfo: []
    };
    const returnData = answers[request.funcName];
    if (!returnData) return route.abort();
    queryNames.add(request.funcName);
    return route.fulfill({
      json: { returnCode: 'ok', returnMessage: '', returnData },
      headers: { 'access-control-allow-origin': '*' }
    });
  });
  await context.route(`**/address/${sender}`, (route) =>
    route.fulfill({
      json: {
        data: {
          account: {
            address: sender,
            nonce: 0,
            balance: '5000000000000000000000'
          }
        }
      },
      headers: { 'access-control-allow-origin': '*' }
    })
  );
  await context.route('**/transaction/cost', (route) =>
    route.fulfill({
      json: { data: { txGasUnits: 6000000 } },
      headers: { 'access-control-allow-origin': '*' }
    })
  );
  await page.getByText('MultiSig', { exact: true }).click();
  await expect(page).toHaveURL(/\/multisig$/);
  await page.getByLabel('MultiSig contract address').fill(contract);
  await page.getByRole('button', { name: 'Load board' }).click();
  await expect(page.getByText('Quorum: 1')).toBeVisible();
  await expect(page.getByText('Your role: BoardMember')).toBeVisible();
  expect(queryNames.size).toBe(5);
  await page.getByLabel('Target address').fill(proposed);
  await page.getByRole('button', { name: 'Review proposal' }).click();
  await expect(
    page.getByRole('heading', { name: 'Review MultiSig operation' })
  ).toBeVisible();
  expect(submitted.get(context)).toHaveLength(0);
  await page.getByRole('button', { name: 'Confirm and sign' }).click();
  await page.getByRole('button', { name: 'Sign', exact: true }).click();
  await expect
    .poll(() => submitted.get(context)?.length, { timeout: 10000 })
    .toBe(1);
  const tx = submitted.get(context)![0];
  expect(tx.receiver.toBech32()).toBe(contract);
  expect(tx.sender.toBech32()).toBe(sender);
  expect(tx.value).toBe(0n);
  expect(tx.gasLimit).toBe(6000000n);
  expect(Buffer.from(tx.data).toString()).toBe(
    'proposeAddBoardMember@' + Address.newFromBech32(proposed).toHex()
  );
  expect(
    await UserVerifier.fromAddress(tx.sender).verify(
      new TransactionComputer().computeBytesForVerifying(tx),
      tx.signature
    )
  ).toBe(true);
});

test('native swap SDK retrieves a local wrap quote and signs only after explicit review', async ({
  page,
  context
}) => {
  const contract = Address.newFromHex(
    '00000000000000000500' + '09'.repeat(22)
  ).toBech32();
  const wrapped = {
    __typename: 'EsdtToken',
    identifier: 'WEGLD-abcdef',
    ticker: 'WEGLD',
    name: 'Wrapped native',
    decimals: 18,
    balance: '0',
    owner: contract,
    assets: null,
    price: '1',
    type: 'FungibleESDT',
    previous24hPrice: '1',
    previous7dPrice: '1',
    valueUSD: '0'
  };
  const cors = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-allow-methods': 'GET,POST,OPTIONS'
  };
  let quoteRequests = 0;
  await page.route(
    'https://devnet-graph.xexchange.com/graphql',
    async (route) => {
      if (route.request().method() === 'OPTIONS')
        return route.fulfill({ status: 204, headers: cors });
      const authorization = (await route.request().allHeaders()).authorization;
      if (!authorization?.startsWith('Bearer '))
        return route.fulfill({
          status: 401,
          json: { errors: [{ message: 'Not authenticated' }] },
          headers: cors
        });
      const { operationName, variables } = route.request().postDataJSON();
      const factory = {
        __typename: 'Factory',
        defaultSlippage: 1,
        slippageValues: [0.5, 1, 2],
        minSlippage: 0.1,
        maxSlippage: 10,
        minSwapAmount: 0.001,
        maintenance: false
      };
      let data: unknown;
      if (operationName === 'swapPackageFilteredTokensWithBalance')
        data = {
          filteredTokens: {
            __typename: 'EsdtConnection',
            edges: [
              { __typename: 'EsdtEdge', node: wrapped, cursor: 'wrapped' }
            ],
            pageInfo: { __typename: 'PageInfo', hasNextPage: false },
            pageData: { __typename: 'PageData', count: 1 }
          },
          userTokens: [],
          wrappingInfo: [{ __typename: 'WrappingInfo', wrappedToken: wrapped }],
          factory
        };
      else if (operationName === 'swapPackageMaintenance') data = { factory };
      else if (operationName === 'swapPackageWrapEgld') {
        quoteRequests++;
        expect(variables.wrappingAmount).toBe('1000000000000000000');
        data = {
          wrapEgld: {
            __typename: 'Transaction',
            value: variables.wrappingAmount,
            receiver: contract,
            gasPrice: 1000000000,
            gasLimit: 5000000,
            data: Buffer.from('wrapEgld').toString('base64'),
            chainID: 'D',
            version: 1
          }
        };
      } else
        return route.fulfill({
          status: 400,
          json: { errors: [{ message: 'Unexpected fixture operation' }] },
          headers: cors
        });
      return route.fulfill({ json: { data }, headers: cors });
    }
  );
  await page.route('**/tokens/WEGLD-abcdef', (route) =>
    route.fulfill({ json: wrapped, headers: cors })
  );
  await page.route('**/network/config', (route) =>
    route.fulfill({
      json: {
        ...networkConfig,
        data: {
          config: {
            ...networkConfig.data.config,
            erd_chain_id: 'D',
            erd_extra_gas_limit_guarded_tx: 50000
          }
        }
      },
      headers: cors
    })
  );
  const address = await loginPem(page);
  await page.getByRole('button', { name: 'Swap', exact: true }).click();
  await page.getByRole('button', { name: 'Connect to swap service' }).click();
  await expect(page.getByLabel('To token')).toContainText('WEGLD');
  await page.getByLabel('To token').selectOption('WEGLD-abcdef');
  await page.getByLabel('Amount', { exact: true }).fill('1');
  await page.getByRole('button', { name: 'Get swap quote' }).click();
  await expect(page.getByText('Minimum received')).toBeVisible();
  expect(quoteRequests).toBe(1);
  expect(submitted.get(context)).toHaveLength(0);
  await page.getByRole('button', { name: 'Review swap transactions' }).click();
  await expect(page.getByText('Transaction 1', { exact: true })).toBeVisible();
  expect(submitted.get(context)).toHaveLength(0);
  await page.getByRole('button', { name: 'Confirm and sign swap' }).click();
  await page.getByRole('button', { name: 'Sign', exact: true }).click();
  await expect
    .poll(() => submitted.get(context)?.length, { timeout: 10000 })
    .toBe(1);
  const transaction = submitted.get(context)![0];
  expect(transaction.sender.toBech32()).toBe(address);
  expect(transaction.receiver.toBech32()).toBe(contract);
  expect(transaction.value).toBe(1000000000000000000n);
  expect(Buffer.from(transaction.data).toString()).toBe('wrapEgld');
  expect(transaction.signature.length).toBe(64);
});

test('real PRF passkey registers, signs and authenticates again using the pinned SDK', async ({
  page,
  context
}) => {
  // Same WebAuthn verification primitives and settings as Extras; the real
  // PostgreSQL-backed Extras HTTP suite qualifies persistence separately.
  const origin = 'https://localhost:3005';
  const toolsOrigin = 'https://tools.example.test';
  const challenges = new Set<string>();
  const credentials = new Map<
    string,
    { credential: WebAuthnCredential; address: string }
  >();
  let registrations = 0;
  let authentications = 0;
  await context.route(toolsOrigin + '/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    const headers = {
      'access-control-allow-origin': origin,
      'access-control-allow-headers': 'content-type',
      'access-control-allow-methods': 'GET,POST,OPTIONS'
    };
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (method === 'GET' && path === '/passkeys/challenge') {
      const challenge = randomBytes(32).toString('base64url');
      challenges.add(challenge);
      return route.fulfill({ json: { challenge }, headers });
    }
    if (
      method !== 'POST' ||
      ![
        '/passkeys/register/verify',
        '/passkeys/authentication/verify'
      ].includes(path)
    )
      return route.abort();

    const body = route.request().postDataJSON();
    let isVerified = false;
    if (challenges.delete(body.challenge)) {
      const response = body.registrationResponse ?? body.authenticationResponse;
      expect(response.clientExtensionResults).toEqual({});
      if (path === '/passkeys/register/verify') {
        const result = await verifyRegistrationResponse({
          response,
          expectedChallenge: body.challenge,
          expectedOrigin: origin,
          expectedRPID: 'localhost',
          requireUserVerification: true,
          requireUserPresence: true,
          supportedAlgorithmIDs: [-7, -257]
        });
        const credential = result.registrationInfo?.credential;
        isVerified = Boolean(
          result.verified && credential && !credentials.has(credential.id)
        );
        if (isVerified && credential) {
          credentials.set(credential.id, {
            credential,
            address: body.passKeyId
          });
          registrations++;
        }
      } else {
        const record = credentials.get(response.id);
        if (record && record.address === body.passKeyId) {
          const result = await verifyAuthenticationResponse({
            response,
            expectedChallenge: body.challenge,
            expectedOrigin: origin,
            expectedRPID: 'localhost',
            requireUserVerification: true,
            credential: record.credential
          });
          isVerified = result.verified;
          if (isVerified) {
            record.credential.counter = result.authenticationInfo.newCounter;
            authentications++;
          }
        }
      }
    }
    return route.fulfill({ json: { isVerified }, headers });
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      ctap2Version: 'ctap2_1',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      hasPrf: true,
      automaticPresenceSimulation: true,
      isUserVerified: true
    }
  } as any);
  await page.goto('/unlock');
  await page.getByText('Create a passkey wallet', { exact: true }).click();
  await page.getByLabel('Wallet name').fill('Local fixture');
  await page
    .getByRole('button', { name: 'Create passkey', exact: true })
    .click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20000 });
  const address = await page.getByTestId('userAddress').getAttribute('title');
  expect(address).toBeTruthy();
  expect(registrations).toBe(1);

  await page.getByText('Sign Message', { exact: true }).click();
  await page
    .getByPlaceholder('Type the message you want to sign')
    .fill('Local passkey proof');
  await page.getByTestId('signMessageBtn').click();
  await expect(page.getByText('Signed', { exact: true })).toBeVisible();
  const payload = await page.getByTestId('signaturePayload').textContent();
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await page
    .getByPlaceholder('Paste the signature payload here')
    .fill(payload!);
  await page
    .getByRole('button', { name: 'Verify', exact: true })
    .last()
    .click();
  await expect(page.getByText('Signature is valid')).toBeVisible();
  await expect(page.getByText(address!, { exact: true })).toBeVisible();

  const authBeforeReload = authentications;
  await page.goto('/unlock');
  await page.reload();
  await page.getByText('Passkey', { exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20000 });
  expect(authentications).toBeGreaterThan(authBeforeReload);
  await expect(page.getByTestId('userAddress')).toHaveAttribute(
    'title',
    address!
  );

  const receiver = UserSecretKey.generate()
    .generatePublicKey()
    .toAddress()
    .toBech32();
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await page.getByTestId('receiverInput').fill(receiver);
  await page.getByTestId('amountInput').fill('1.25');
  await page.getByTestId('sendBtn').click();
  await expect(page.getByTestId('confirmReceiver')).toHaveText(receiver);
  await expect(page.getByTestId('confirmAmount')).toContainText('1.25');
  await page.getByTestId('confirmBtn').click();
  await page.getByRole('button', { name: 'Sign', exact: true }).click();
  await expect
    .poll(() => submitted.get(context)?.length, { timeout: 10000 })
    .toBe(1);
  const tx = submitted.get(context)![0];
  expect(tx.sender.toBech32()).toBe(address);
  expect(tx.receiver.toBech32()).toBe(receiver);
  expect(tx.value).toBe(1250000000000000000n);
  expect(
    await UserVerifier.fromAddress(tx.sender).verify(
      new TransactionComputer().computeBytesForVerifying(tx),
      tx.signature
    )
  ).toBe(true);
});
