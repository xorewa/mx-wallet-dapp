import { EnvironmentsEnum } from 'lib/sdkDapp';
import { NetworkType } from 'types';

export const sharedNetworks: NetworkType[] = [
  {
    default: false,
    id: EnvironmentsEnum.devnet,
    name: 'Devnet',
    apiAddress: 'https://devnet-api.multiversx.com',
    gatewayUrl: '',
    // Was pointed at a local proxy (localhost:3031) whose own upstream was a
    // dead Cloudflare quick-tunnel — faucet requests reported success but
    // never reached the real chain. Real devnet faucet requires reCAPTCHA
    // (no site key configured here), so self-service funding is honestly
    // unavailable until VITE_APP_GOOGLE_RECAPTCHA_KEY is set, rather than a
    // silent false success. Use ldevnet for captcha-bypassed local funding.
    extrasApi: 'https://devnet-extras-api.multiversx.com',
    sampleAuthenticatedDomains: ['https://devnet-api.multiversx.com'],
    sovereignContractAddress: '',
    walletAddress: 'https://devnet-wallet.multiversx.com',
    faucet: true,
    hasSovereignTransfer: true
  },
  {
    default: false,
    id: EnvironmentsEnum.mainnet,
    name: 'Mainnet',
    apiAddress: 'https://api.multiversx.com',
    gatewayUrl: '',
    extrasApi: 'https://extras-api.multiversx.com',
    sampleAuthenticatedDomains: ['https://api.multiversx.com'],
    sovereignContractAddress: '',
    walletAddress: 'https://wallet.multiversx.com',
    hasSovereignTransfer: true
  },
  {
    default: false,
    id: EnvironmentsEnum.testnet,
    name: 'Testnet',
    apiAddress: 'https://testnet-api.multiversx.com',
    gatewayUrl: '',
    extrasApi: 'https://testnet-extras-api.multiversx.com',
    sampleAuthenticatedDomains: ['https://testnet-api.multiversx.com'],
    sovereignContractAddress: '',
    walletAddress: 'https://testnet-wallet.multiversx.com',
    faucet: true,
    hasSovereignTransfer: true
  },
  {
    default: false,
    id: 'sovereign',
    name: 'Sovereign',
    apiAddress: 'http://localhost:3002',
    gatewayUrl: 'http://localhost:3002',
    extrasApi: 'http://localhost:3001',
    sampleAuthenticatedDomains: ['http://localhost:3002'],
    sovereignContractAddress: '',
    walletAddress: 'https://localhost:3000',
    WEGLDid: 'WEGLD-bd4d79',
    hrp: 'erd',
    faucet: true,
    hasRegisterToken: true,
    hasSovereignTransfer: true
  },
  {
    default: false,
    id: 'ldevnet',
    name: 'LDevnet',
    apiAddress: 'https://192.168.1.147:3001',
    // No gatewayUrl: the ldevnet gateway (chain-simulator, now a plain http://
    // LAN address) emits no CORS headers and — being http:// on an https://
    // page — would also be blocked as mixed content by the browser. The
    // apiAddress above is a full mx-api-service (CORS-enabled) that serves
    // accounts/network-config/tx-broadcast — same pattern as devnet/testnet/
    // mainnet, which also use gatewayUrl: ''. Empty string keeps the
    // gatewayAdapter inactive (its request interceptor early-returns when
    // apiAddress is set and gatewayUrl is falsy). The raw gateway
    // (192.168.1.147:7950) is wired into mx-extras-service's GATEWAY_URL
    // instead, where CORS/mixed-content don't apply (Node, not a browser).
    gatewayUrl: '',
    explorerAddress: 'https://192.168.1.147:3003',
    websocketUrl: 'https://192.168.1.147:6002',
    // Dedicated ldevnet extras (funds chain 'L') on :3029.
    extrasApi: 'http://localhost:3029',
    sampleAuthenticatedDomains: ['https://192.168.1.147:3001'],
    sovereignContractAddress: '',
    walletAddress: 'https://localhost:3000',
    hrp: 'erd',
    faucet: true,
    hasSovereignTransfer: true
  }
];
