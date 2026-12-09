import {
  Abi,
  Address,
  ApiNetworkProvider,
  MultisigController
} from 'lib/sdkCore';
import abiJson from './multisig.abi.json';

// Upstream audited release v0.45.5 ABI, with the same endpoints and types
// used by sdk-core v16.1.0. The deployed wallet serves the same WASM.
export const multisigAbi = Abi.create(abiJson);

export const getContractAddress = (input: string, hrp: string) => {
  const address = Address.newFromBech32(input.trim());
  if (
    address.getHrp() !== hrp ||
    address.equals(Address.Zero()) ||
    !address.isSmartContract()
  ) {
    throw new Error('Enter a smart contract address for the active network.');
  }
  return address.toBech32();
};

export const readBoard = async ({
  apiAddress,
  chainId,
  multisigAddress,
  userAddress
}: {
  apiAddress: string;
  chainId: string;
  multisigAddress: string;
  userAddress: string;
}) => {
  const controller = new MultisigController({
    chainID: chainId,
    networkProvider: new ApiNetworkProvider(apiAddress),
    abi: multisigAbi
  });
  const options = { multisigAddress };
  const [quorum, members, proposers, role, actions] = await Promise.all([
    controller.getQuorum(options),
    controller.getAllBoardMembers(options),
    controller.getAllProposers(options),
    controller.getUserRole({ ...options, userAddress }),
    controller.getPendingActionFullInfo(options)
  ]);

  const groupIds = [
    ...new Set(
      actions
        .filter((action) => action.groupId !== 0)
        .map((action) => action.groupId)
    )
  ];
  const groups = Object.fromEntries(
    await Promise.all(
      groupIds.map(
        async (groupId) =>
          [
            groupId,
            await controller.getActionGroup({ multisigAddress, groupId })
          ] as const
      )
    )
  );
  return {
    multisigAddress,
    quorum,
    members,
    proposers,
    role,
    actions,
    ...(groupIds.length ? { groups } : {})
  };
};

export type Board = Awaited<ReturnType<typeof readBoard>>;
