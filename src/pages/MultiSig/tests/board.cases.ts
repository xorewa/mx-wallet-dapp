import { Address, MultisigController } from 'lib/sdkCore';
import { getContractAddress, readBoard } from '../board';

const contract = Address.newFromHex('00000000000000000500' + '01'.repeat(22));
const user = Address.newFromHex('02'.repeat(32));
const address = contract.toBech32();
const userAddress = user.toBech32();

describe('MultiSig board', () => {
  afterEach(() => jest.restoreAllMocks());

  it('accepts a nonzero contract address in the required HRP', () => {
    expect(getContractAddress(' ' + address + ' ', 'erd')).toBe(address);
  });

  it.each([
    ['invalid', 'erd'],
    [userAddress, 'erd'],
    [Address.Zero().toBech32(), 'erd'],
    [address, 'other']
  ])('rejects an invalid contract address or HRP', (value, hrp) => {
    expect(() => getContractAddress(value, hrp)).toThrow();
  });

  it('loads quorum, members, proposers, the current user role and pending actions using SDK queries', async () => {
    const quorum = jest
      .spyOn(MultisigController.prototype, 'getQuorum')
      .mockResolvedValue(2);
    const members = jest
      .spyOn(MultisigController.prototype, 'getAllBoardMembers')
      .mockResolvedValue([userAddress]);
    const proposers = jest
      .spyOn(MultisigController.prototype, 'getAllProposers')
      .mockResolvedValue([]);
    const role = jest
      .spyOn(MultisigController.prototype, 'getUserRole')
      .mockResolvedValue(
        'BoardMember' as Awaited<ReturnType<MultisigController['getUserRole']>>
      );
    const actions = jest
      .spyOn(MultisigController.prototype, 'getPendingActionFullInfo')
      .mockResolvedValue([]);

    await expect(
      readBoard({
        apiAddress: 'http://localhost:3000',
        chainId: 'local',
        multisigAddress: address,
        userAddress
      })
    ).resolves.toEqual({
      multisigAddress: address,
      quorum: 2,
      members: [userAddress],
      proposers: [],
      role: 'BoardMember',
      actions: []
    });
    for (const method of [quorum, members, proposers, actions]) {
      expect(method).toHaveBeenCalledWith({ multisigAddress: address });
    }
    expect(role).toHaveBeenCalledWith({
      multisigAddress: address,
      userAddress
    });
  });

  it('fails closed when any required query fails', async () => {
    jest
      .spyOn(MultisigController.prototype, 'getQuorum')
      .mockRejectedValue(new Error('VM query failed'));
    jest
      .spyOn(MultisigController.prototype, 'getAllBoardMembers')
      .mockResolvedValue([]);
    jest
      .spyOn(MultisigController.prototype, 'getAllProposers')
      .mockResolvedValue([]);
    jest
      .spyOn(MultisigController.prototype, 'getUserRole')
      .mockResolvedValue(
        'None' as Awaited<ReturnType<MultisigController['getUserRole']>>
      );
    jest
      .spyOn(MultisigController.prototype, 'getPendingActionFullInfo')
      .mockResolvedValue([]);
    await expect(
      readBoard({
        apiAddress: 'http://localhost:3000',
        chainId: 'local',
        multisigAddress: address,
        userAddress
      })
    ).rejects.toThrow('VM query failed');
  });
});
