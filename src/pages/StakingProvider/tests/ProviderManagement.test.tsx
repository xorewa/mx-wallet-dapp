import { act, fireEvent, render, screen } from '@testing-library/react';
import { Address, ApiNetworkProvider } from 'lib/sdkCore';
import { parseValidatorKeysFile } from 'pages/ValidatorDashboard/helpers/parseValidatorKeysFile';
import type {
  StakingProviderType,
  ValidatorKeyPosition
} from 'redux/endpoints';
import { ProviderManagement } from '../components/ProviderManagement';
import {
  prepareProviderOperation,
  providerNodeActions,
  ProviderOperation
} from '../helpers/providerActions';

const address = Address.newFromHex('34'.repeat(32)).toBech32();
const contract = Address.newFromHex(
  '00000000000000000500' + '04'.repeat(22)
).toBech32();
const amount = 10000n * 10n ** 18n;
const provider: StakingProviderType = {
  provider: contract,
  owner: address,
  featured: false,
  numNodes: 4,
  numUsers: 2,
  stake: amount.toString(),
  topUp: '0',
  locked: amount.toString(),
  apr: 0.1,
  serviceFee: 0.1,
  delegationCap: '0',
  checkCapOnRedelegate: true
};
const available = { blsKey: '01'.repeat(96), status: 'notStaked' };
const staked = { blsKey: '02'.repeat(96), status: 'staked' };
const cooling = {
  blsKey: '03'.repeat(96),
  status: 'unStaked',
  remainingUnBondPeriod: 4
};
const ready = { blsKey: '04'.repeat(96), status: 'unStaked' };
const jailed = { blsKey: '05'.repeat(96), status: 'jailed' };
const initialNodes = [available, staked, cooling, ready, jailed];
let nodes: ValidatorKeyPosition[] = initialNodes;
let providers: StakingProviderType[] = [provider];
let status = 'idle';
let failed = false;
const refreshProviders = jest.fn();
const refreshNodes = jest.fn();
const sendTransactions = jest.fn();
const resetTransactionStatus = jest.fn();
jest.mock('redux/endpoints', () => ({
  useGetOwnedProvidersQuery: () => ({
    currentData: providers,
    refetch: refreshProviders,
    isError: failed
  }),
  useGetValidatorKeysQuery: () => ({
    currentData: nodes,
    refetch: refreshNodes,
    isError: failed,
    isLoading: failed
  })
}));
jest.mock('hooks', () => ({
  useSendTransactions: () => ({
    sendTransactions,
    transactionStatus: status,
    resetTransactionStatus
  })
}));
jest.mock('pages/ValidatorDashboard/helpers/parseValidatorKeysFile', () => ({
  parseValidatorKeysFile: jest.fn()
}));
const props = {
  address,
  apiAddress: 'http://localhost:9000',
  chainId: 'local',
  decimals: 18,
  currency: 'EGLD',
  provider
};
const args = {
  owner: address,
  chainId: 'local',
  provider,
  nodes: initialNodes,
  decimals: 18,
  balance: amount.toString()
};
const build = (operation: ProviderOperation, overrides = {}) =>
  prepareProviderOperation({ ...args, operation, ...overrides });
beforeEach(() => {
  jest.clearAllMocks();
  nodes = initialNodes;
  providers = [provider];
  status = 'idle';
  failed = false;
  refreshProviders.mockImplementation(() => ({
    unwrap: async () => providers
  }));
  refreshNodes.mockImplementation(() => ({ unwrap: async () => nodes }));
  sendTransactions.mockResolvedValue('session');
  jest
    .spyOn(ApiNetworkProvider.prototype, 'getAccount')
    .mockResolvedValue({ balance: amount } as Awaited<
      ReturnType<ApiNetworkProvider['getAccount']>
    >);
});
afterEach(() => jest.restoreAllMocks());

describe('Provider management uses upstream payloads', () => {
  it('offers only eligible node actions and rejects invalid keys', () => {
    expect(providerNodeActions(available)).toEqual(['stake', 'remove']);
    expect(providerNodeActions(staked)).toEqual(['unstake']);
    expect(providerNodeActions(cooling)).toEqual(['restake']);
    expect(providerNodeActions(ready)).toEqual(['restake', 'unbond']);
    expect(providerNodeActions(jailed)).toEqual(['unjail']);
    expect(providerNodeActions({ ...available, blsKey: 'bad' })).toEqual([]);
  });
  it.each([
    ['stake', available, 'stakeNodes', 49050000n, 0n],
    ['unstake', staked, 'unStakeNodes', 7050000n, 0n],
    ['restake', cooling, 'reStakeUnStakedNodes', 49050000n, 0n],
    ['unbond', ready, 'unBondNodes', 7050000n, 0n],
    ['unjail', jailed, 'unJailNodes', 7050000n, 2500000000000000000n],
    ['remove', available, 'removeNodes', 7050000n, 0n]
  ] as const)(
    'prepares exact %s transaction',
    async (action, node, endpoint, gas, value) => {
      const tx = await build({ action, keys: [node.blsKey] });
      expect(tx.sender.toBech32()).toBe(address);
      expect(tx.receiver.toBech32()).toBe(contract);
      expect(tx.chainID).toBe('local');
      expect(tx.value).toBe(value);
      expect(tx.gasLimit).toBe(gas);
      expect(Buffer.from(tx.data).toString()).toBe(
        endpoint + '@' + node.blsKey
      );
    }
  );
  it('encodes fee, uncapped cap, cap toggles and metadata', async () => {
    const tests: [ProviderOperation, string][] = [
      [{ action: 'fee', input: '12.34' }, 'changeServiceFee@04d2'],
      [{ action: 'fee', input: '0' }, 'changeServiceFee@00'],
      [{ action: 'cap', input: '0' }, 'modifyTotalDelegationCap@00'],
      [
        { action: 'capCheck', enabled: true },
        'setCheckCapOnReDelegateRewards@74727565'
      ],
      [
        { action: 'capCheck', enabled: false },
        'setCheckCapOnReDelegateRewards@66616c7365'
      ],
      [
        {
          action: 'metadata',
          name: 'Test',
          website: 'https://example.test',
          identifier: 'id'
        },
        'setMetaData@54657374@68747470733a2f2f6578616d706c652e74657374@6964'
      ]
    ];
    for (const [operation, payload] of tests) {
      const tx = await build(operation);
      expect(Buffer.from(tx.data).toString()).toBe(payload);
      expect(tx.gasLimit).toBe(6000000n);
    }
  });
  it('protects ownership, balance, cap and node state', async () => {
    await expect(
      build(
        { action: 'fee', input: '1' },
        { provider: { ...provider, owner: contract } }
      )
    ).rejects.toThrow('does not own');
    await expect(build({ action: 'fee', input: '100.01' })).rejects.toThrow(
      'at most'
    );
    await expect(build({ action: 'fee', input: '-1' })).rejects.toThrow(
      'Enter a fee'
    );
    await expect(build({ action: 'cap', input: '1' })).rejects.toThrow(
      'locked stake'
    );
    await expect(
      build({ action: 'metadata', name: '', website: '', identifier: '' })
    ).rejects.toThrow('provider name');
    await expect(build({ action: 'stake', keys: [] })).rejects.toThrow(
      'distinct'
    );
    await expect(
      build({ action: 'stake', keys: [available.blsKey, available.blsKey] })
    ).rejects.toThrow('distinct');
    await expect(
      build({ action: 'unbond', keys: [cooling.blsKey] })
    ).rejects.toThrow('no longer eligible');
    await expect(
      build(
        { action: 'stake', keys: [available.blsKey] },
        { provider: { ...provider, locked: '0' } }
      )
    ).rejects.toThrow('insufficient');
    await expect(
      build({ action: 'unjail', keys: [jailed.blsKey] }, { balance: '0' })
    ).rejects.toThrow('insufficient');
  });
  it('adds only unregistered distinct keys with proof bytes', async () => {
    const key = '06'.repeat(96),
      signature = new Uint8Array(48).fill(7);
    const tx = await build({ action: 'add', proofs: [{ key, signature }] });
    expect(Buffer.from(tx.data).toString()).toBe(
      'addNodes@' + key + '@' + '07'.repeat(48)
    );
    await expect(
      build({ action: 'add', proofs: [{ key: available.blsKey, signature }] })
    ).rejects.toThrow('unregistered');
    await expect(
      build({ action: 'add', proofs: [{ key, signature: new Uint8Array(1) }] })
    ).rejects.toThrow('unregistered');
  });
  it('reviews a fee and fresh owner before signing', async () => {
    render(<ProviderManagement {...props} />);
    fireEvent.click(screen.getByText('Refresh provider'));
    fireEvent.change(screen.getByLabelText('New service fee (%)'), {
      target: { value: '12.34' }
    });
    fireEvent.click(screen.getByText('Review service fee'));
    expect(screen.getByText('Review provider operation')).toBeTruthy();
    expect(sendTransactions).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    expect(
      Buffer.from(sendTransactions.mock.calls[0][0][0].data).toString()
    ).toBe('changeServiceFee@04d2');
    fireEvent.click(screen.getByText('Disable cap check on redelegation'));
    providers = [];
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    expect(screen.getByRole('alert').textContent).toContain(
      'ownership changed'
    );
    expect(sendTransactions).toHaveBeenCalledTimes(1);
  });
  it('supports settings, batch review and error states', async () => {
    const { rerender } = render(<ProviderManagement {...props} />);
    fireEvent.change(screen.getByLabelText(/Delegation cap \(EGLD/), {
      target: { value: '0' }
    });
    fireEvent.click(screen.getByText('Review delegation cap'));
    fireEvent.click(screen.getByText('Cancel'));
    fireEvent.change(screen.getByLabelText('Provider name'), {
      target: { value: 'Name' }
    });
    fireEvent.change(screen.getByLabelText('Website'), {
      target: { value: 'https://example.test' }
    });
    fireEvent.change(screen.getByLabelText('Identity'), {
      target: { value: 'id' }
    });
    fireEvent.click(screen.getByText('Review metadata'));
    fireEvent.click(screen.getByText('Cancel'));
    fireEvent.click(screen.getByRole('checkbox', { name: available.blsKey }));
    fireEvent.click(screen.getByText('Stake selected (1)'));
    fireEvent.click(screen.getByText('Cancel'));
    fireEvent.click(screen.getByRole('checkbox', { name: available.blsKey }));
    fireEvent.click(screen.getByRole('button', { name: 'Unjail' }));
    expect(screen.getByText(/Unjail fees:/)).toBeTruthy();
    fireEvent.click(screen.getByText('Cancel'));
    status = 'success';
    rerender(<ProviderManagement {...props} />);
    expect(screen.getByRole('status')).toBeTruthy();
    status = 'fail';
    failed = true;
    nodes = [];
    rerender(<ProviderManagement {...props} />);
    expect(screen.getAllByRole('alert')).toHaveLength(2);
  });
  it('only retains public proof bytes after reading the PEM', async () => {
    const key = '06'.repeat(96),
      signature = new Uint8Array(48).fill(7);
    const sign = jest.fn().mockReturnValue(signature);
    jest.mocked(parseValidatorKeysFile).mockResolvedValue({
      getSigners: () => [{ getPubkey: () => ({ hex: () => key }), sign }]
    } as unknown as Awaited<ReturnType<typeof parseValidatorKeysFile>>);
    render(<ProviderManagement {...props} />);
    await act(async () => {
      fireEvent.change(screen.getByLabelText('Add validator keys (PEM)'), {
        target: { files: [new File(['synthetic'], 'fixture.pem')] }
      });
    });
    expect(sign).toHaveBeenCalledWith(
      Address.newFromBech32(contract).getPublicKey()
    );
    expect(screen.getByText('Review provider operation')).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    expect(
      Buffer.from(sendTransactions.mock.calls[0][0][0].data).toString()
    ).toBe('addNodes@' + key + '@' + '07'.repeat(48));
    jest.mocked(parseValidatorKeysFile).mockRejectedValue(new Error('invalid'));
    await act(async () => {
      fireEvent.change(screen.getByLabelText('Add validator keys (PEM)'), {
        target: { files: [new File(['invalid'], 'fixture.pem')] }
      });
    });
    expect(screen.getByRole('alert').textContent).toContain(
      'Unable to read validator PEM'
    );
  });
});
