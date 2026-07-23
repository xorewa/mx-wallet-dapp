import { getCurrentNetwork } from './getCurrentNetwork';

export function getDelegationApi() {
  const { delegationApi } = getCurrentNetwork() as any;
  return delegationApi;
}
