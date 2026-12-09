import { act, fireEvent, render, screen } from '@testing-library/react';
import { Address, ApiNetworkProvider } from 'lib/sdkCore';
import type { ValidatorKeyPosition } from 'redux/endpoints';
import { ValidatorKeyManagement } from '../components/ValidatorKeyManagement';
import {
  prepareValidatorKeyAction,
  prepareValidatorTokenAction,
  availableValidatorStake,
  withdrawableValidatorStake,
  validatorKeyActions,
  ValidatorKeyAction,
  VALIDATOR_STAKE_PER_KEY,
  VALIDATOR_UNJAIL_FEE
} from '../helpers/validatorKeyActions';

const address = Address.newFromHex('12'.repeat(32)).toBech32();
const staked = { blsKey: '01'.repeat(96), status: 'staked' };
const waiting = {
  blsKey: '02'.repeat(96),
  status: 'queued',
  queueIndex: 3,
  queueSize: 8
};
const cooling = {
  blsKey: '03'.repeat(96),
  status: 'unStaked',
  remainingUnBondPeriod: 10
};
const ready = {
  blsKey: '04'.repeat(96),
  status: 'unStaked',
  remainingUnBondPeriod: 0
};
const jailed = { blsKey: '05'.repeat(96), status: 'jailed' };
const initialKeys = [staked, waiting, cooling, ready, jailed];
const totalStaked = (VALIDATOR_STAKE_PER_KEY * 5n).toString();
const balance = (VALIDATOR_UNJAIL_FEE * 2n).toString();
const context = {
  address,
  chainId: 'local',
  currentKeys: initialKeys,
  totalStaked,
  balance
};
const props = {
  address,
  chainId: 'local',
  apiAddress: 'http://localhost:9000',
  decimals: 18,
  currency: 'EGLD',
  otherPending: false
};
let currentKeys: ValidatorKeyPosition[] = initialKeys;
let transactionStatus = 'idle';
const matured = 2n * 10n ** 18n;
const stakeSnapshot = {
  totalStaked,
  unstakedTokens: [
    { amount: matured.toString() },
    { amount: '1', expires: 9999999999 }
  ]
};
let loading = false;
let failed = false;
const refetchKeys = jest.fn();
const refetchStake = jest.fn();
const sendTransactions = jest.fn();
const resetTransactionStatus = jest.fn();

jest.mock('redux/endpoints', () => ({
  useGetValidatorKeysQuery: () => ({
    currentData: currentKeys,
    isLoading: loading,
    isError: failed,
    refetch: refetchKeys
  }),
  useGetValidatorStakeQuery: () => ({
    currentData: stakeSnapshot,
    isLoading: loading,
    isError: failed,
    refetch: refetchStake
  })
}));
jest.mock('hooks', () => ({
  useSendTransactions: () => ({
    sendTransactions,
    resetTransactionStatus,
    transactionStatus
  })
}));

beforeEach(() => {
  jest.clearAllMocks();
  currentKeys = initialKeys;
  transactionStatus = 'idle';
  loading = false;
  failed = false;
  refetchKeys.mockImplementation(() => ({ unwrap: async () => currentKeys }));
  refetchStake.mockImplementation(() => ({
    unwrap: async () => stakeSnapshot
  }));
  sendTransactions.mockResolvedValue('session');
  jest.spyOn(ApiNetworkProvider.prototype, 'getAccount').mockResolvedValue({
    balance: BigInt(balance)
  } as Awaited<ReturnType<ApiNetworkProvider['getAccount']>>);
});
afterEach(() => jest.restoreAllMocks());

describe('Validator key management', () => {
  it('matches upstream eligibility for staked, queued, unstaked and jailed keys', () => {
    expect(validatorKeyActions(staked)).toEqual(['unstake']);
    expect(validatorKeyActions(waiting)).toEqual(['unstake']);
    expect(validatorKeyActions(cooling)).toEqual(['restake']);
    expect(validatorKeyActions(ready)).toEqual(['restake', 'unbond']);
    expect(
      validatorKeyActions({ ...ready, remainingUnBondPeriod: undefined })
    ).toEqual(['restake', 'unbond']);
    expect(
      validatorKeyActions({ ...ready, remainingUnBondPeriod: '0' })
    ).toEqual(['restake', 'unbond']);
    expect(validatorKeyActions(jailed)).toEqual(['unjail']);
    expect(validatorKeyActions({ ...staked, blsKey: 'invalid' })).toEqual([]);
    expect(validatorKeyActions({ ...staked, status: 'unknown' })).toEqual([]);
  });

  it.each([
    ['unstake', staked, 'unStakeNodes', 6050000n, 0n],
    ['restake', cooling, 'reStakeUnStakedNodes', 48000000n, 0n],
    ['unbond', ready, 'unBondNodes', 6050000n, 0n],
    ['unjail', jailed, 'unJail', 6050000n, VALIDATOR_UNJAIL_FEE]
  ] as const)(
    'builds and reviews exact %s transaction fields with SDK 16',
    async (action, key, endpoint, gas, amount) => {
      const tx = await prepareValidatorKeyAction({
        ...context,
        action,
        selectedKeys: [key.blsKey]
      });
      expect(tx.sender.toBech32()).toBe(address);
      expect(tx.receiver.toBech32()).toBe(
        'erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqplllst77y4l'
      );
      expect(tx.chainID).toBe('local');
      expect(tx.gasLimit).toBe(gas);
      expect(tx.value).toBe(amount);
      expect(Buffer.from(tx.data).toString()).toBe(endpoint + '@' + key.blsKey);
      expect(tx.signature.length).toBe(0);
    }
  );

  it('fails closed on changed keys, duplicates, cooldown, insufficient required stake and unjail funds', async () => {
    const validate = (
      action: ValidatorKeyAction,
      selectedKeys: string[],
      overrides = {}
    ) =>
      prepareValidatorKeyAction({
        ...context,
        action,
        selectedKeys,
        ...overrides
      });
    await expect(validate('unbond', [cooling.blsKey])).rejects.toThrow(
      'no longer eligible'
    );
    await expect(
      validate('unbond', [ready.blsKey], { currentKeys: [] })
    ).rejects.toThrow('no longer eligible');
    await expect(validate('unstake', [])).rejects.toThrow('distinct');
    await expect(
      validate('unstake', [staked.blsKey, staked.blsKey])
    ).rejects.toThrow('distinct');
    await expect(
      validate('restake', [ready.blsKey], { totalStaked: '1' })
    ).rejects.toThrow('below the required');
    await expect(
      validate('restake', [ready.blsKey], { totalStaked: 'unknown' })
    ).rejects.toThrow('unavailable');
    await expect(
      validate('unjail', [jailed.blsKey], { balance: '1' })
    ).rejects.toThrow('Insufficient balance');
  });

  it('prepares a batch for exactly the selected eligible keys', async () => {
    const tx = await prepareValidatorKeyAction({
      ...context,
      action: 'unstake',
      selectedKeys: [staked.blsKey, waiting.blsKey]
    });
    expect(tx.gasLimit).toBe(12050000n);
    expect(Buffer.from(tx.data).toString()).toBe(
      'unStakeNodes@' + staked.blsKey + '@' + waiting.blsKey
    );
  });

  it('reviews the unjail fee and refreshes all relevant state before signing', async () => {
    render(<ValidatorKeyManagement {...props} />);
    expect(screen.getByText('Queue position: 3/8')).toBeTruthy();
    expect(
      screen.getByText('Unbond cooldown: 10 rounds remaining')
    ).toBeTruthy();
    fireEvent.click(screen.getByText('Refresh'));
    expect(refetchKeys).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Unjail' }));
    expect(screen.getByText(/Unjail fee:/)).toBeTruthy();
    expect(sendTransactions).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    expect(refetchKeys).toHaveBeenCalledTimes(2);
    expect(refetchStake).toHaveBeenCalledTimes(2);
    const tx = sendTransactions.mock.calls[0][0][0];
    expect(tx.value).toBe(VALIDATOR_UNJAIL_FEE);
  });

  it('does not sign a changed key or a selection after switching sessions', async () => {
    const { unmount } = render(<ValidatorKeyManagement {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Unbond' }));
    currentKeys = initialKeys.map((key) =>
      key.blsKey === ready.blsKey ? { ...key, remainingUnBondPeriod: 10 } : key
    );
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    expect(screen.getByRole('alert').textContent).toContain(
      'no longer eligible'
    );
    expect(sendTransactions).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Cancel'));
    fireEvent.click(screen.getByRole('button', { name: 'Unjail' }));
    let finish!: (
      value: Awaited<ReturnType<ApiNetworkProvider['getAccount']>>
    ) => void;
    jest.spyOn(ApiNetworkProvider.prototype, 'getAccount').mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    );
    fireEvent.click(screen.getByText('Confirm and sign'));
    unmount();
    await act(async () => {
      finish({ balance: BigInt(balance) } as Awaited<
        ReturnType<ApiNetworkProvider['getAccount']>
      >);
    });
    expect(sendTransactions).not.toHaveBeenCalled();
  });

  it('supports a reviewed batch, loading/errors and pending operations', async () => {
    const { rerender } = render(<ValidatorKeyManagement {...props} />);
    fireEvent.click(screen.getByRole('checkbox', { name: staked.blsKey }));
    fireEvent.click(screen.getByRole('checkbox', { name: waiting.blsKey }));
    fireEvent.click(screen.getByText('Unstake selected (2)'));
    expect(screen.getByText(/Review: Unstake 2/)).toBeTruthy();
    fireEvent.click(screen.getByText('Cancel'));
    fireEvent.click(screen.getByRole('checkbox', { name: waiting.blsKey }));
    expect(screen.getByText('Unstake selected (1)')).toBeTruthy();
    rerender(<ValidatorKeyManagement {...props} otherPending />);
    expect(screen.getByText('Unstake selected (1)')).toHaveProperty(
      'disabled',
      true
    );
    transactionStatus = 'success';
    rerender(<ValidatorKeyManagement {...props} />);
    expect(screen.getByRole('status')).toBeTruthy();
    transactionStatus = 'fail';
    loading = true;
    failed = true;
    currentKeys = [];
    rerender(<ValidatorKeyManagement {...props} />);
    expect(screen.getByText('No registered validator keys.')).toBeTruthy();
    expect(screen.getByText('Loading validator keys…')).toBeTruthy();
    expect(screen.getAllByRole('alert')).toHaveLength(2);
  });
});

describe('Validator token unstake and withdrawal', () => {
  const snapshot = {
    totalStaked,
    unstakedTokens: [
      { amount: matured.toString() },
      { amount: '100', expires: 99 }
    ]
  };
  const request = {
    address,
    chainId: 'local',
    snapshot,
    keys: initialKeys,
    decimals: 18,
    now: 50,
    input: '1'
  };
  it('retains the upstream minimum deposit and excludes pending withdrawals', () => {
    expect(availableValidatorStake(snapshot, initialKeys)).toBe(
      BigInt(totalStaked) - 1250n * 10n ** 18n
    );
    expect(availableValidatorStake(snapshot, [])).toBe(BigInt(totalStaked));
    expect(availableValidatorStake({ totalStaked: '1' }, initialKeys)).toBe(0n);
    expect(withdrawableValidatorStake(snapshot, initialKeys, 50)).toBe(matured);
    expect(withdrawableValidatorStake(snapshot, [], 100)).toBe(matured + 100n);
    expect(
      withdrawableValidatorStake(
        { ...snapshot, totalStaked: '0' },
        initialKeys,
        50
      )
    ).toBe(0n);
    expect(() =>
      withdrawableValidatorStake(
        { ...snapshot, unstakedTokens: [{ amount: '1', expires: -1 }] },
        [],
        50
      )
    ).toThrow('Invalid withdrawal expiry');
  });
  it('builds the real upstream unstake-amount and no-argument withdrawal transactions', async () => {
    const unstake = await prepareValidatorTokenAction({
      ...request,
      action: 'unstakeTokens'
    });
    expect(Buffer.from(unstake.data).toString()).toBe(
      'unStakeTokens@0de0b6b3a7640000'
    );
    expect(unstake.gasLimit).toBe(6000000n);
    expect(unstake.value).toBe(0n);
    const withdrawal = await prepareValidatorTokenAction({
      ...request,
      action: 'withdrawTokens',
      reviewedWithdrawal: matured
    });
    expect(Buffer.from(withdrawal.data).toString()).toBe('unBondTokens');
    expect(withdrawal.gasLimit).toBe(6000000n);
    expect(withdrawal.receiver.toBech32()).toBe(unstake.receiver.toBech32());
    await expect(
      prepareValidatorTokenAction({
        ...request,
        action: 'withdrawTokens',
        reviewedWithdrawal: matured - 1n
      })
    ).rejects.toThrow('changed');
    await expect(
      prepareValidatorTokenAction({
        ...request,
        action: 'unstakeTokens',
        input: '0.1'
      })
    ).rejects.toThrow('Minimum');
    await expect(
      prepareValidatorTokenAction({
        ...request,
        action: 'unstakeTokens',
        input: '999999'
      })
    ).rejects.toThrow('exceeds');
  });
  it('reviews token input and withdrawal before sending', async () => {
    render(<ValidatorKeyManagement {...props} />);
    fireEvent.change(screen.getByLabelText('Amount to unstake (EGLD)'), {
      target: { value: '1' }
    });
    fireEvent.click(screen.getByText('Review unstake amount'));
    expect(screen.getByText('Review: Unstake 1 EGLD')).toBeTruthy();
    expect(sendTransactions).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    expect(
      Buffer.from(sendTransactions.mock.calls[0][0][0].data).toString()
    ).toBe('unStakeTokens@0de0b6b3a7640000');
    fireEvent.click(screen.getByRole('button', { name: /^Withdraw 2/ }));
    expect(screen.getByText(/Review: Withdraw 2/)).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    expect(
      Buffer.from(sendTransactions.mock.calls[1][0][0].data).toString()
    ).toBe('unBondTokens');
  });
});
