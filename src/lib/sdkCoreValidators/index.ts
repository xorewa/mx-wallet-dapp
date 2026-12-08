// sdk-core's `validators` module (staking/topping-up/unstaking/unbonding/
// changing-rewards-address/converting-to-delegation transaction builders) is
// NOT re-exported from the package root -- confirmed by reading
// node_modules/@multiversx/sdk-core/out/index.d.ts directly, unlike
// `accountManagement`/`delegation`/`wallet` which are. Deep-imported here for
// the same reason lib/sdkGuardiansProvider exists: one place documenting the
// boundary, instead of every call site needing to know it.
export { ValidatorsTransactionsFactory } from '@multiversx/sdk-core/out/validators/validatorsTransactionsFactory';
export { ValidatorsSigners } from '@multiversx/sdk-core/out/validators/validatorsSigner';
export type {
  StakingInput,
  ToppingUpInput,
  UnstakingInput,
  UnbondingInput,
  ChangingRewardsAddressInput,
  NewDelegationContractFromValidatorDataInput
} from '@multiversx/sdk-core/out/validators/resources';
