export interface NetworkType {
  WEGLDid?: string;
  apiAddress: string;
  default: boolean;
  drwaRegistryAddress?: string;
  explorerAddress?: string;
  extrasApi: string;
  faucet?: boolean;
  hasRegisterToken?: boolean;
  hasSovereignTransfer?: boolean;
  gatewayUrl: string;
  id: string;
  name: string;
  mrvRegistryAddress?: string;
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
