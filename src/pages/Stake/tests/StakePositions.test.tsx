import { act, fireEvent, render, screen } from '@testing-library/react';
import { Address } from 'lib/sdkCore';
import type {
  AccountDelegationType,
  StakingProviderType
} from 'redux/endpoints';
import {
  createStakePositionTransaction,
  readStakeAmount,
  stakeCapabilities,
  StakeAction,
  validateStakeAction
} from '../stakePosition';
import { StakePositions } from '../StakePositions';

const address = Address.newFromHex('02'.repeat(32)).toBech32();
const contract = Address.newFromHex(
  '00000000000000000500' + '01'.repeat(22)
).toBech32();
const position: AccountDelegationType = {
  address,
  contract,
  userActiveStake: '1000000',
  userUnBondable: '200000',
  claimableRewards: '300000',
  userUndelegatedList: [{ amount: '200000', seconds: 0 }]
};
const provider: StakingProviderType = {
  provider: contract,
  owner: address,
  featured: false,
  numNodes: 1,
  numUsers: 5,
  stake: '0',
  topUp: '0',
  locked: '0',
  apr: 5,
  serviceFee: 10,
  delegationCap: '0',
  maxDelegationCap: '0'
};
const context = {
  address,
  position,
  provider,
  chainId: 'D',
  decimals: 6,
  minDelegation: '100000'
};
const props = { address, chainId: 'D', decimals: 6, currency: 'TOKEN' };
const sendTransactions = jest.fn().mockResolvedValue('session');
const resetTransactionStatus = jest.fn();
const refetchPositions = jest.fn();
const refetchProviders = jest.fn();
const refetchDelegation = jest.fn();
let data = [position];
let loading = false;
let failure = false;
let status = 'idle';
jest.mock('hooks', () => ({
  useSendTransactions: () => ({
    sendTransactions,
    resetTransactionStatus,
    transactionStatus: status
  })
}));
jest.mock('redux/endpoints', () => ({
  useGetAccountDelegationQuery: () => ({
    data,
    currentData: data,
    isLoading: loading,
    isError: failure,
    isFetching: false,
    refetch: refetchPositions
  }),
  useGetProvidersQuery: () => ({ data: [provider], refetch: refetchProviders }),
  useGetNetworkDelegationQuery: () => ({
    data: { minDelegation: context.minDelegation },
    refetch: refetchDelegation
  })
}));
jest.mock('lib/sdkDappUtils', () => ({
  formatAmount: ({ input }: { input: string }) => input
}));

beforeEach(() => {
  jest.clearAllMocks();
  data = [position];
  loading = false;
  failure = false;
  status = 'idle';
  refetchPositions.mockImplementation(() => ({ unwrap: async () => data }));
  refetchProviders.mockImplementation(() => ({
    unwrap: async () => [provider]
  }));
  refetchDelegation.mockImplementation(() => ({
    unwrap: async () => ({ minDelegation: context.minDelegation })
  }));
});

describe('Staking position transaction rules', () => {
  it('uses exact decimal parsing and rejects zero, negative and overprecision amounts', () => {
    expect(readStakeAmount('1.123456', 6)).toBe(1123456n);
    expect(readStakeAmount('1', 0)).toBe(1n);
    for (const value of ['', '0', '-1', '1e-2', '1.0000001'])
      expect(() => readStakeAmount(value, 6)).toThrow();
    expect(() => readStakeAmount('1', -1)).toThrow();
  });
  it('uses upstream active stake, claimable rewards, cap and withdrawal cooldown rules', () => {
    expect(stakeCapabilities(position, provider)).toEqual({
      unstake: true,
      claim: true,
      redelegate: true,
      withdraw: true
    });
    expect(
      stakeCapabilities(
        {
          ...position,
          userActiveStake: '0',
          claimableRewards: '0',
          userUnBondable: '0'
        },
        provider
      )
    ).toEqual({
      unstake: false,
      claim: false,
      redelegate: false,
      withdraw: false
    });
    expect(stakeCapabilities(position).redelegate).toBe(false);
    expect(
      stakeCapabilities(position, {
        ...provider,
        checkCapOnRedelegate: true,
        maxDelegationCap: '1000000',
        maxRedelegateAmountAllowed: '250000'
      }).redelegate
    ).toBe(false);
    expect(
      stakeCapabilities(position, {
        ...provider,
        checkCapOnRedelegate: true,
        maxDelegationCap: '1000000',
        maxRedelegateAmountAllowed: '300000'
      }).redelegate
    ).toBe(true);
    expect(
      stakeCapabilities(position, { ...provider, checkCapOnRedelegate: true })
        .redelegate
    ).toBe(true);
    expect(
      stakeCapabilities(
        {
          ...position,
          userUndelegatedList: [{ amount: '200000', seconds: 30 }]
        },
        provider
      ).withdraw
    ).toBe(false);
    expect(
      stakeCapabilities(
        { ...position, userUndelegatedList: undefined },
        provider
      ).withdraw
    ).toBe(true);
    expect(() =>
      stakeCapabilities({ ...position, userActiveStake: 'invalid' }, provider)
    ).toThrow('unavailable');
  });
  it('requires the minimum unstake and remaining position, with full unstake allowed below minimum', () => {
    for (const amount of ['0.01', '0.95', '2'])
      expect(() =>
        validateStakeAction(position, provider, 'unstake', amount, 6, '100000')
      ).toThrow();
    expect(() =>
      validateStakeAction(position, provider, 'unstake', '0.5', 6)
    ).toThrow('Minimum');
    expect(
      validateStakeAction(position, provider, 'unstake', '0.5', 6, '100000')
    ).toBe(500000n);
    expect(
      validateStakeAction(
        { ...position, userActiveStake: '50000' },
        provider,
        'unstake',
        '0.05',
        6,
        '100000'
      )
    ).toBe(50000n);
    expect(() =>
      validateStakeAction(
        { ...position, claimableRewards: '0' },
        provider,
        'claim',
        '',
        6,
        '100000'
      )
    ).toThrow('not available');
  });
  it.each<[StakeAction, string, bigint]>([
    ['unstake', 'unDelegate@07a120', 12000000n],
    ['claim', 'claimRewards', 2000000n],
    ['redelegate', 'reDelegateRewards', 12000000n],
    ['withdraw', 'withdraw', 12000000n]
  ])(
    'builds the exact unsigned SDK transaction for %s',
    async (action, payload, gasLimit) => {
      const tx = await createStakePositionTransaction({
        ...context,
        action,
        input: '0.5'
      });
      expect(tx.receiver.toBech32()).toBe(contract);
      expect(tx.sender.toBech32()).toBe(address);
      expect(tx.chainID).toBe('D');
      expect(tx.gasLimit).toBe(gasLimit);
      expect(tx.value).toBe(0n);
      expect(Buffer.from(tx.data).toString()).toBe(payload);
      expect(tx.signature.length).toBe(0);
    }
  );
  it('rejects a foreign position and invalid contract', async () => {
    await expect(
      createStakePositionTransaction({
        ...context,
        position: { ...position, address: contract },
        action: 'claim',
        input: ''
      })
    ).rejects.toThrow('another account');
    await expect(
      createStakePositionTransaction({
        ...context,
        position: { ...position, contract: address },
        action: 'claim',
        input: ''
      })
    ).rejects.toThrow('Invalid delegation');
  });
});

describe('Staking position review', () => {
  it('shows the existing stake and pending withdrawal and confirms a claim only after refresh', async () => {
    render(<StakePositions {...props} />);
    expect(screen.getByText('Your staking positions')).toBeTruthy();
    fireEvent.click(screen.getByText('Refresh'));
    expect(refetchPositions).toHaveBeenCalledTimes(1);
    refetchPositions.mockClear();
    expect(screen.getByText(/Ready to finalize/)).toBeTruthy();
    fireEvent.click(screen.getByText('Claim rewards'));
    expect(screen.getByText('Review: Claim rewards')).toBeTruthy();
    expect(sendTransactions).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    expect(refetchPositions).toHaveBeenCalled();
    expect(sendTransactions).toHaveBeenCalledTimes(1);
  });
  it('requires the unstake cooldown acknowledgment and exact amount before confirmation', async () => {
    render(<StakePositions {...props} />);
    fireEvent.click(screen.getByText('Unstake'));
    expect(screen.getByText('Confirm and sign')).toHaveProperty(
      'disabled',
      true
    );
    fireEvent.change(screen.getByLabelText('Amount to unstake (TOKEN)'), {
      target: { value: '0.5' }
    });
    fireEvent.click(screen.getByRole('checkbox'));
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    expect(refetchDelegation).toHaveBeenCalled();
    expect(
      Buffer.from(sendTransactions.mock.calls[0][0][0].data).toString()
    ).toBe('unDelegate@07a120');
  });
  it('revalidates the latest available reward cap and position instead of signing stale state', async () => {
    const rendered = render(<StakePositions {...props} />);
    fireEvent.click(screen.getByText('Stake rewards'));
    data = [];
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    expect(screen.getByRole('alert').textContent).toContain(
      'no longer available'
    );
    expect(sendTransactions).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Cancel'));
    data = [position];
    rendered.rerender(<StakePositions {...props} />);
    fireEvent.click(screen.getByText('Stake rewards'));
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    expect(refetchProviders).toHaveBeenCalled();
    expect(sendTransactions).toHaveBeenCalledTimes(1);
  });
  it('shows errors, loading, transaction outcomes, and incomplete data without spending funds', async () => {
    loading = true;
    failure = true;
    data = [];
    const rendered = render(<StakePositions {...props} />);
    expect(screen.getByText(/Loading your delegations/)).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain(
      'could not be loaded'
    );
    loading = false;
    failure = false;
    status = 'success';
    data = [{ ...position, userActiveStake: '-' }];
    rendered.rerender(<StakePositions {...props} />);
    expect(screen.getByText(/Incomplete staking data/)).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('confirmed');
    status = 'fail';
    rendered.rerender(<StakePositions {...props} />);
    expect(screen.getByText('Staking operation unsuccessful.')).toBeTruthy();
    expect(sendTransactions).not.toHaveBeenCalled();
  });
});
