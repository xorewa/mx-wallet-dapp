export enum HooksEnum {
  login = 'login',
  logout = 'logout',
  sign = 'sign',
  signMessage = 'sign-message'
}

export enum RouteNamesEnum {
  home = '/',
  dashboard = '/dashboard',
  unlock = '/unlock',
  disclaimer = '/disclaimer',
  send = '/send',
  logout = '/logout',
  sign = '/sign',
  signMessage = '/sign-message',
  sovereignTransfer = '/sovereign-transfer',
  issueToken = '/issue-token',
  issueCollection = '/issue-collection',
  createNft = '/create-nft',
  registerToken = '/register-token',
  faucet = '/faucet',
  receive = '/receive',
  transactions = '/transactions',
  tokens = '/tokens',
  buy = '/buy',
  swap = '/swap',
  stake = '/stake',
  staking = '/staking',
  stakingProvider = '/staking-provider/:provider',
  guardian = '/guardian'
}

export enum HooksPageEnum {
  sign = `/hook/${HooksEnum.sign}`,
  login = `/hook/${HooksEnum.login}`,
  logout = `/hook/${HooksEnum.logout}`,
  signMessage = `/hook/${HooksEnum.signMessage}`
}
