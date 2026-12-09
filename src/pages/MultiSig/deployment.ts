import {
  Address,
  MultisigTransactionsFactory,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import { multisigAbi } from './board';
import bytecodeUrl from './multisig-full.wasm?url';

// Same bytecode served by the reference Devnet wallet, matched to release
// mx-contracts-rs v0.45.5 (Multisig release audit, 2024-10-29).
export const DEPLOYMENT_SHA256 =
  '6d21700d1102d53c380dfad710fc9b646d1049759db542b01e3c5a02a44742c1';
export const DEPLOYMENT_GAS_LIMIT = 150000000n;

export const loadBytecode = async () => {
  const response = await fetch(bytecodeUrl);
  if (!response.ok)
    throw new Error('MultiSig deployment bytecode is unavailable.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hash = Buffer.from(digest).toString('hex');
  if (hash !== DEPLOYMENT_SHA256)
    throw new Error('MultiSig deployment bytecode failed verification.');
  return bytes;
};

export const createDeploymentTransaction = async (
  userAddress: string,
  chainId: string
) => {
  const sender = Address.newFromBech32(userAddress);
  const bytecode = await loadBytecode();
  const factory = new MultisigTransactionsFactory({
    config: new TransactionsFactoryConfig({ chainID: chainId }),
    abi: multisigAbi
  });
  // Match upstream wallet: start with the current user as the only board
  // member and quorum one; other members are added by proposals.
  return factory.createTransactionForDeploy(sender, {
    quorum: 1,
    board: [sender],
    gasLimit: DEPLOYMENT_GAS_LIMIT,
    bytecode
  });
};
