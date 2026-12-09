export enum HooksEnum {
  login = 'login',
  logout = 'logout',
  sign = 'sign',
  signMessage = 'sign-message'
}

export enum RouteNamesEnum {
  home = '/',
  dashboard = '/dashboard',
  tokens = '/tokens',
  nfts = '/nfts',
  transactions = '/transactions',
  unlock = '/unlock',
  disclaimer = '/disclaimer',
  send = '/send',
  receive = '/receive',
  swap = '/swap',
  buy = '/buy',
  logout = '/logout',
  sign = '/sign',
  signMessage = '/sign-message',
  multisig = '/multisig',
  sovereignTransfer = '/sovereign-transfer',
  issueToken = '/issue-token',
  createNft = '/issue-nft',
  registerToken = '/register-token',
  faucet = '/faucet',
  hub = '/hub',
  guardian = '/guardian',
  setGuardian = '/set-guardian',
  stake = '/stake',
  legacyDelegation = '/legacy-delegation',
  validate = '/validate',
  stakingProvider = '/staking-provider'
}

export enum HooksPageEnum {
  sign = `/hook/${HooksEnum.sign}`,
  login = `/hook/${HooksEnum.login}`,
  logout = `/hook/${HooksEnum.logout}`,
  signMessage = `/hook/${HooksEnum.signMessage}`
}
