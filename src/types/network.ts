export interface NetworkType {
  WEGLDid?: string;
  apiAddress: string;
  default: boolean;
  explorerAddress?: string;
  extrasApi: string;
  // Our upstream-compatible, independently hosted Tools API.
  toolsApi?: string;
  faucet?: boolean;
  // Only set for networks backed by our own self-hosted guardian co-signer
  // (mx-multi-factor-auth-go-service) -- absent everywhere else, which keeps
  // the Guardian feature honestly hidden rather than probing a nonexistent
  // service.
  guardianServiceUrl?: string;
  guardianServiceId?: string;
  hasRegisterToken?: boolean;
  hasSovereignTransfer?: boolean;
  // Only set for networks with a real xExchange instance (devnet/mainnet/
  // testnet) -- absent on sovereign/ldevnet, which keeps Swap honestly
  // hidden there instead of embedding a broken iframe.
  swapUrl?: string;
  swapGraphQlAddress?: string;
  // Real sdk-dapp field (out/types/network.types.d.ts) consumed internally by
  // its MetaMask provider (an @multiversx/sdk-web-wallet-iframe-provider
  // iframe pointed at this URL) -- only set for devnet/mainnet/testnet, which
  // have a real MultiversX-hosted Snap page at this address; absent on
  // sovereign/ldevnet, which keeps MetaMask honestly failing there (no
  // equivalent infra) instead of embedding a broken iframe.
  iframeWalletAddress?: string;
  gatewayUrl: string;
  id: string;
  name: string;
  sampleAuthenticatedDomains: string[];
  sovereignContractAddress: string;
  walletAddress: string;
  websocketUrl?: string;
  hrp?: string;
}

export const emptyNetwork: NetworkType = {
  apiAddress: '',
  default: false,
  extrasApi: '',
  gatewayUrl: '',
  id: 'not-configured',
  name: 'NOT CONFIGURED',
  sampleAuthenticatedDomains: [],
  sovereignContractAddress: '',
  walletAddress: '',
  WEGLDid: ''
};
