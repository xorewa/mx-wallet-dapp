import { delay, http } from 'msw';
import { setupWorker } from 'msw/browser';

import { GAS_LIMIT } from 'lib/sdkDapp';
import {
  testNetwork,
  keystoreAccount,
  keystoreWalletTokens,
  keystoreWalletNfts,
  pemAccount,
  pemWalletTokens,
  pemWalletNfts,
  dappConfig,
  networkConfig,
  pemAccountGuarded,
  faucetSettings,
  keystoreWalletCollections,
  pendingTransactionKeystoreWallet,
  emptyWalletAccount,
  transactions
} from './data';
import { issueContract } from './data/issueContract';
import { mockResponse } from './serverUtils';

let submittedTransaction: Record<string, unknown> | undefined;

export const handlers = [
  http.get(`${testNetwork.apiAddress}/dapp/config`, mockResponse(dappConfig)),
  // Model an asynchronous economics response so browser tests wait for
  // real signing-panel data before interacting.
  http.get(`${testNetwork.apiAddress}/economics`, async () => {
    await delay(1000);
    return mockResponse({ price: 1 })();
  }),
  http.get(
    `${testNetwork.apiAddress}/websocket/config`,
    mockResponse({ url: 'websocket.invalid' })
  ),
  http.get(
    `${testNetwork.apiAddress}/network/config`,
    mockResponse(networkConfig)
  ),
  http.get(
    `${testNetwork.apiAddress}/accounts/${keystoreAccount.address}`,
    mockResponse(keystoreAccount)
  ),
  http.get(
    `${testNetwork.apiAddress}/blocks`,
    mockResponse([
      {
        hash: '6d3ff1d52f18d056a524c0f18549e4e931c2349a8833d6067b42277012de6565'
      }
    ])
  ),
  http.get(
    `${testNetwork.apiAddress}/blocks/latest`,
    mockResponse([
      {
        hash: 'cb94247aa2bf73f8879e1934892ba756eaa35192d275c035b71cf23de97df4ff'
      }
    ])
  ),
  // The signing panel now fetches independent token metadata before
  // rendering its amount and asset label. Use the same account fixtures.
  http.get(`${testNetwork.apiAddress}/tokens/:identifier`, ({ params }) => {
    const token = [...keystoreWalletTokens, ...pemWalletTokens].find(
      (item) => item.identifier === params.identifier
    );
    return token ? mockResponse(token)() : new Response(null, { status: 404 });
  }),
  http.get(`${testNetwork.apiAddress}/nfts/:identifier`, ({ params }) => {
    // Synthetic metadata for the sign-hook fixture's nonzero-nonce asset.
    const signHookNft = {
      identifier: 'DME-bde2b8-01',
      collection: 'DME-bde2b8',
      type: 'NonFungibleESDT',
      nonce: 1,
      name: 'Sign hook test NFT',
      ticker: 'DME-bde2b8',
      balance: '1',
      media: []
    };
    const nft = [...keystoreWalletNfts, ...pemWalletNfts, signHookNft].find(
      (item) => item.identifier === params.identifier
    );
    return nft ? mockResponse(nft)() : new Response(null, { status: 404 });
  }),
  http.get(
    `${testNetwork.apiAddress}/accounts/${emptyWalletAccount.address}`,
    mockResponse(emptyWalletAccount)
  ),
  http.get(
    `${testNetwork.apiAddress}/accounts/${keystoreAccount.address}/tokens`,
    mockResponse(keystoreWalletTokens)
  ),
  http.get(
    `${testNetwork.apiAddress}/accounts/${keystoreAccount.address}/nfts`,
    mockResponse(keystoreWalletNfts)
  ),
  http.get(
    `${testNetwork.apiAddress}/accounts/${keystoreAccount.address}/roles/collections`,
    mockResponse(keystoreWalletCollections)
  ),
  http.post(
    `${testNetwork.apiAddress}/accounts/${keystoreAccount.address}/transactions`,
    mockResponse(pendingTransactionKeystoreWallet)
  ),
  http.post(`${testNetwork.apiAddress}/transactions`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    submittedTransaction = {
      ...body,
      txHash: pendingTransactionKeystoreWallet.txHash,
      status: 'success',
      results: []
    };
    return mockResponse({ txHash: pendingTransactionKeystoreWallet.txHash })();
  }),
  http.get(`${testNetwork.apiAddress}/transactions`, ({ request }) => {
    const hashes = new URL(request.url).searchParams.get('hashes');
    const data = hashes
      ? submittedTransaction &&
        hashes.split(',').includes(pendingTransactionKeystoreWallet.txHash)
        ? [submittedTransaction]
        : []
      : transactions;
    return mockResponse(data)();
  }),
  http.get(
    `${testNetwork.apiAddress}/accounts/${pemAccount.address}`,
    mockResponse(pemAccount)
  ),
  http.get(
    `${testNetwork.apiAddress}/accounts/${pemAccount.address}/tokens`,
    mockResponse(pemWalletTokens)
  ),
  http.get(
    `${testNetwork.apiAddress}/accounts/${pemAccount.address}/nfts`,
    mockResponse(pemWalletNfts)
  ),
  http.get(
    `${testNetwork.apiAddress}/accounts/${pemAccountGuarded.address}`,
    mockResponse(pemAccount)
  ),
  http.get(
    `${testNetwork.apiAddress}/accounts/${pemAccountGuarded.address}/tokens`,
    mockResponse(pemWalletTokens)
  ),
  http.get(
    `${testNetwork.apiAddress}/accounts/${pemAccountGuarded.address}/nfts`,
    mockResponse(pemWalletNfts)
  ),
  http.get(
    `${testNetwork.apiAddress}/accounts/${issueContract.address}`,
    mockResponse(issueContract)
  ),
  http.get(
    `${testNetwork.extrasApiAddress}/faucet/settings`,
    mockResponse(faucetSettings)
  ),
  http.post(
    `${testNetwork.extrasApiAddress}/faucet`,
    mockResponse({
      status: 'success'
    })
  ),
  http.get(
    `${testNetwork.apiAddress}/transactions/ppu/0`,
    mockResponse({
      lastBlock: 0,
      fast: GAS_LIMIT,
      faster: GAS_LIMIT
    })
  )
];

// This configures a request mocking server with the given request handlers.
const worker = setupWorker(...handlers);

export { worker };
