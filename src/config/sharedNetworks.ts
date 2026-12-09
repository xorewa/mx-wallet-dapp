import { EnvironmentsEnum } from 'lib/sdkDapp';
import { DEFAULT_SERVICE_ID } from 'lib/sdkGuardiansProvider';
import { NetworkType } from 'types';

export const sharedNetworks: NetworkType[] = [
  {
    default: false,
    id: EnvironmentsEnum.devnet,
    toolsApi: import.meta.env.VITE_APP_DEVNET_TOOLS_API_URL,
    swapGraphQlAddress:
      import.meta.env.VITE_APP_DEVNET_SWAP_GRAPHQL_URL ??
      'https://devnet-graph.xexchange.com/graphql',
    guardianServiceUrl: import.meta.env.VITE_APP_DEVNET_GUARDIAN_SERVICE_URL,
    guardianServiceId:
      import.meta.env.VITE_APP_DEVNET_GUARDIAN_SERVICE_ID ?? DEFAULT_SERVICE_ID,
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
    // NOT set on real MultiversX networks (devnet/testnet/mainnet) -- this is
    // a project-specific feature for our own sovereign-shard networks
    // (sovereign, ldevnet) only. Confirmed against the live devnet wallet
    // (devnet-wallet.multiversx.com): it has no Sovereign Transfer concept
    // anywhere in its UI. Was previously `true` here too -- a leftover from
    // this config block being cloned from the sovereign/ldevnet entries.
    swapUrl: 'https://devnet.xexchange.com/swap',
    iframeWalletAddress: 'https://devnet-snap.multiversx.com'
  },
  {
    default: false,
    id: EnvironmentsEnum.mainnet,
    toolsApi: import.meta.env.VITE_APP_MAINNET_TOOLS_API_URL,
    swapGraphQlAddress:
      import.meta.env.VITE_APP_MAINNET_SWAP_GRAPHQL_URL ??
      'https://graph.xexchange.com/graphql',
    guardianServiceUrl: import.meta.env.VITE_APP_MAINNET_GUARDIAN_SERVICE_URL,
    guardianServiceId:
      import.meta.env.VITE_APP_MAINNET_GUARDIAN_SERVICE_ID ??
      DEFAULT_SERVICE_ID,
    name: 'Mainnet',
    apiAddress: 'https://api.multiversx.com',
    gatewayUrl: '',
    extrasApi: 'https://extras-api.multiversx.com',
    sampleAuthenticatedDomains: ['https://api.multiversx.com'],
    sovereignContractAddress: '',
    walletAddress: 'https://wallet.multiversx.com',
    swapUrl: 'https://xexchange.com/swap',
    iframeWalletAddress: 'https://snap.multiversx.com'
  },
  {
    default: false,
    id: EnvironmentsEnum.testnet,
    toolsApi: import.meta.env.VITE_APP_TESTNET_TOOLS_API_URL,
    swapGraphQlAddress:
      import.meta.env.VITE_APP_TESTNET_SWAP_GRAPHQL_URL ??
      'https://testnet-graph.xexchange.com/graphql',
    guardianServiceUrl: import.meta.env.VITE_APP_TESTNET_GUARDIAN_SERVICE_URL,
    guardianServiceId:
      import.meta.env.VITE_APP_TESTNET_GUARDIAN_SERVICE_ID ??
      DEFAULT_SERVICE_ID,
    name: 'Testnet',
    apiAddress: 'https://testnet-api.multiversx.com',
    gatewayUrl: '',
    extrasApi: 'https://testnet-extras-api.multiversx.com',
    sampleAuthenticatedDomains: ['https://testnet-api.multiversx.com'],
    sovereignContractAddress: '',
    walletAddress: 'https://testnet-wallet.multiversx.com',
    faucet: true,
    swapUrl: 'https://testnet.xexchange.com/swap',
    iframeWalletAddress: 'https://testnet-snap.multiversx.com'
  },
  {
    default: false,
    id: 'sovereign',
    toolsApi: import.meta.env.VITE_APP_SOVEREIGN_TOOLS_API_URL,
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
    toolsApi: import.meta.env.VITE_APP_LDEVNET_TOOLS_API_URL,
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
    // Self-hosted mx-multi-factor-auth-go-service (Guardian on-chain 2FA
    // co-signer) -- see NewArc/ocelot/mx-multi-factor-auth-go-service.
    // Reuses DEFAULT_SERVICE_ID rather than a made-up id: the resolver's
    // extendProviderInfoNetworkUrls() only ADDS a network URL to an EXISTING
    // registry entry, it never registers a brand-new serviceId -- and
    // DEFAULT_SERVICE_ID is the only entry the library ships. Our backend
    // speaks the identical TCSGuardianProvider wire contract, so mapping this
    // network's traffic for that same id to our own URL is exactly what the
    // API is for.
    // Same-origin path (not the service's own plain-http :3030 directly):
    // this dev server runs over https (vite.config.ts `https: true`), and
    // browsers silently block an https page fetching http as mixed content.
    // '/guardian-proxy' is a vite.config.ts server.proxy rule -- the browser
    // only ever talks to this already-trusted dev-server origin, and Vite's
    // own Node process forwards the request server-side to the real
    // plain-http service on :3030, where mixed-content rules don't apply.
    // No new cert, no browser trust prompt, no service-side code change.
    guardianServiceUrl: 'https://localhost:3005/guardian-proxy',
    guardianServiceId: DEFAULT_SERVICE_ID,
    sampleAuthenticatedDomains: ['https://192.168.1.147:3001'],
    sovereignContractAddress: '',
    walletAddress: 'https://localhost:3000',
    hrp: 'erd',
    faucet: true,
    hasSovereignTransfer: true
  }
];
