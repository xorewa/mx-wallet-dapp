import './board.cases';
import './operations.cases';
import './assets.cases';
import { webcrypto } from 'crypto';
import { readFileSync } from 'fs';
import { resolve as resolvePath } from 'path';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/react';
import {
  Address,
  ApiNetworkProvider,
  ChangeQuorum,
  MultisigController,
  UserRoleEnum
} from 'lib/sdkCore';
import { refreshNativeAuthTokenLogin } from 'lib/sdkDapp';
import { mockBoard } from './mockBoard';
import { registryGet } from './mockHttp';
import type { Board } from '../board';
import { createDeploymentTransaction, loadBytecode } from '../deployment';
import { BoardSession, MultiSig } from '../MultiSig';
import { listBoards } from '../registry';

const sendTransactions = jest.fn();
const resetTransactionStatus = jest.fn();
let transactionStatus = 'idle';
let transactionSessions: Record<string, unknown> = {};
const registryPost = jest.fn();
const registryDelete = jest.fn();
jest.mock('axios', () => ({
  create: () => ({
    get: (...args: unknown[]) => registryGet(...args),
    post: (...args: unknown[]) => registryPost(...args),
    delete: (...args: unknown[]) => registryDelete(...args)
  })
}));
let networkApi = 'http://localhost:3000';
let networkHrp: string | undefined;
let networkToolsApi: string | undefined;

jest.mock('hooks', () => ({
  useSendTransactions: () => ({
    sendTransactions,
    resetTransactionStatus,
    transactionStatus
  })
}));
jest.mock('lib/sdkDapp', () => ({
  useGetTransactionSessions: () => transactionSessions,
  refreshNativeAuthTokenLogin: jest.fn(),
  useGetAccount: () => ({ address: user }),
  useGetNetworkConfig: () => ({
    network: { chainId: 'local', egldLabel: 'TOKEN' }
  })
}));
jest.mock('components/NetworkSwitcher/hooks/useSignMessage', () => ({
  useSignMessage: () => jest.fn()
}));
jest.mock('react-redux', () => ({
  useSelector: () => ({
    activeNetwork: {
      apiAddress: networkApi,
      hrp: networkHrp,
      toolsApi: networkToolsApi
    }
  })
}));
jest.mock('redux/selectors', () => ({ networkSelector: jest.fn() }));
jest.mock('wrappers', () => ({
  AuthRedirectWrapper: ({ children }: { children: React.ReactNode }) => children
}));

const contract = Address.newFromHex(
  '00000000000000000500' + '01'.repeat(22)
).toBech32();
const signer = Address.newFromHex('02'.repeat(32));
const user = signer.toBech32();
const target = Address.newFromHex('03'.repeat(32)).toBech32();
const context = {
  apiAddress: 'http://localhost:3000',
  chainId: 'local',
  userAddress: user,
  hrp: 'erd',
  currency: 'TOKEN'
};
const board: Board = {
  multisigAddress: contract,
  quorum: 1,
  role: UserRoleEnum.BoardMember,
  members: [user],
  proposers: [target],
  actions: [
    {
      actionId: 1,
      groupId: 0,
      signers: [signer],
      actionData: new ChangeQuorum(1)
    }
  ]
};

beforeEach(() => {
  jest.clearAllMocks();
  jest
    .spyOn(ApiNetworkProvider.prototype, 'queryContract')
    .mockRejectedValue(new Error('Unexpected network query in test'));
  mockBoard(board);
  jest
    .spyOn(ApiNetworkProvider.prototype, 'estimateTransactionCost')
    .mockResolvedValue({ gasLimit: 6000000 } as Awaited<
      ReturnType<ApiNetworkProvider['estimateTransactionCost']>
    >);
  transactionStatus = 'idle';
  transactionSessions = {};
  networkApi = context.apiAddress;
  networkHrp = undefined;
  networkToolsApi = undefined;
});

afterEach(() => jest.restoreAllMocks());

const load = async () => {
  fireEvent.change(screen.getByLabelText('MultiSig contract address'), {
    target: { value: contract }
  });
  await act(async () => {
    fireEvent.click(screen.getByText('Load board'));
  });
  expect(MultisigController.prototype.getQuorum).toHaveBeenCalledWith({
    multisigAddress: contract
  });
  await screen.findByText('Board overview');
};

it('inspects board roles without sending any transaction', async () => {
  render(<BoardSession {...context} />);
  expect(screen.getByText('Load board')).toHaveProperty('disabled', true);
  await load();
  expect(screen.getByText('Quorum: 1')).toBeTruthy();
  expect(screen.getByText('Your role: BoardMember')).toBeTruthy();
  expect(screen.getByText('Recorded signatures: 1')).toBeTruthy();
  expect(screen.getByText('Withdraw signature')).toBeTruthy();
  expect(screen.getByText('Perform proposal')).toBeTruthy();
  expect(sendTransactions).not.toHaveBeenCalled();
});

it('clears stale state on new input and hides proposal controls for nonmembers', async () => {
  mockBoard({
    ...board,
    role: UserRoleEnum.None,
    members: [],
    proposers: [],
    actions: []
  });
  render(<BoardSession {...context} />);
  await load();
  expect(screen.getByText('No board members')).toBeTruthy();
  expect(screen.getByText('No proposers')).toBeTruthy();
  expect(screen.getByText('No pending proposals')).toBeTruthy();
  expect(screen.queryByText('Review proposal')).toBeNull();
  fireEvent.change(screen.getByLabelText('MultiSig contract address'), {
    target: { value: 'invalid' }
  });
  expect(screen.queryByText('Board overview')).toBeNull();
  await act(async () => {
    fireEvent.click(screen.getByText('Load board'));
  });
  await screen.findByRole('alert');
});

it('reviews and cancels a proposal without preparing or signing it', async () => {
  render(<BoardSession {...context} />);
  await load();
  fireEvent.change(screen.getByLabelText('Proposal type'), {
    target: { value: 'transfer' }
  });
  fireEvent.change(screen.getByLabelText('Target address'), {
    target: { value: target }
  });
  fireEvent.change(
    screen.getByLabelText(
      'Amount in indivisible TOKEN units (not whole tokens)'
    ),
    { target: { value: '5' } }
  );
  fireEvent.click(screen.getByText('Review proposal'));
  expect(screen.getByText('Review MultiSig operation')).toBeTruthy();
  fireEvent.click(screen.getByText('Cancel'));
  expect(screen.queryByText('Review MultiSig operation')).toBeNull();
  expect(
    ApiNetworkProvider.prototype.estimateTransactionCost
  ).not.toHaveBeenCalled();
  expect(sendTransactions).not.toHaveBeenCalled();
});

it('only invokes the existing sender after explicit confirmation', async () => {
  sendTransactions.mockResolvedValue('session');
  render(<BoardSession {...context} />);
  await load();
  fireEvent.click(screen.getByText('Perform proposal'));
  expect(screen.getByText('Review MultiSig operation')).toBeTruthy();
  expect(sendTransactions).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(screen.getByText('Confirm and sign'));
  });
  expect(sendTransactions).toHaveBeenCalledTimes(1);
  expect(
    Buffer.from(sendTransactions.mock.calls[0][0][0].data).toString()
  ).toBe('performAction@01');
  await waitFor(() => expect(screen.queryByText('Board overview')).toBeNull());
});

it('rejects invalid proposals and fails closed on stale state', async () => {
  render(<BoardSession {...context} />);
  await load();
  fireEvent.change(screen.getByLabelText('Proposal type'), {
    target: { value: 'changeQuorum' }
  });
  fireEvent.change(screen.getByLabelText('New quorum'), {
    target: { value: '3' }
  });
  fireEvent.click(screen.getByText('Review proposal'));
  await screen.findByRole('alert');
  fireEvent.click(screen.getByText('Withdraw signature'));
  mockBoard({ ...board, quorum: 2 });
  await act(async () => {
    fireEvent.click(screen.getByText('Confirm and sign'));
  });
  expect(
    await screen.findByText(
      'The board has changed. Reload it and review again.'
    )
  ).toBeTruthy();
  expect(sendTransactions).not.toHaveBeenCalled();
});

it('remounts and clears board state when the network changes', async () => {
  const { rerender } = render(<MultiSig />);
  await load();
  networkApi = 'http://localhost:3001';
  rerender(<MultiSig />);
  expect(screen.queryByText('Board overview')).toBeNull();
  expect(screen.getByLabelText('MultiSig contract address')).toHaveProperty(
    'value',
    ''
  );
});

it.each(['success', 'fail'])('shows transaction status %s', (status) => {
  transactionStatus = status;
  render(<BoardSession {...context} />);
  expect(
    screen.getByRole(status === 'success' ? 'status' : 'alert')
  ).toBeTruthy();
});

it('supports signing an unsigned proposal and prevents loads during a pending transaction', async () => {
  mockBoard({ ...board, actions: [{ ...board.actions[0], signers: [] }] });
  const { rerender } = render(<BoardSession {...context} />);
  await load();
  expect(screen.queryByText('Perform proposal')).toBeNull();
  fireEvent.click(screen.getByText('Sign proposal'));
  await act(async () => {
    fireEvent.click(screen.getByText('Confirm and sign'));
  });
  expect(
    Buffer.from(sendTransactions.mock.calls[0][0][0].data).toString()
  ).toBe('sign@01');
  transactionStatus = 'pending';
  rerender(<BoardSession {...context} />);
  expect(screen.getByText('Load board')).toHaveProperty('disabled', true);
  expect(screen.getByLabelText('MultiSig contract address')).toHaveProperty(
    'disabled',
    true
  );
});

it('does not send a prepared operation after the account or network session has changed', async () => {
  networkHrp = 'erd';
  let finish!: (
    response: Awaited<ReturnType<ApiNetworkProvider['estimateTransactionCost']>>
  ) => void;
  let started!: () => void;
  const estimationStarted = new Promise<void>((resolve) => {
    started = resolve;
  });
  jest
    .spyOn(ApiNetworkProvider.prototype, 'estimateTransactionCost')
    .mockImplementation(() => {
      started();
      return new Promise((resolve) => {
        finish = resolve;
      });
    });
  const { rerender } = render(<MultiSig />);
  await load();
  fireEvent.click(screen.getByText('Perform proposal'));
  await act(async () => {
    fireEvent.click(screen.getByText('Confirm and sign'));
    await estimationStarted;
  });
  expect(screen.getByText('Confirm and sign')).toHaveProperty('disabled', true);
  networkApi = 'http://localhost:3001';
  rerender(<MultiSig />);
  await act(async () => {
    finish({ gasLimit: 6000000 } as Awaited<
      ReturnType<ApiNetworkProvider['estimateTransactionCost']>
    >);
  });
  expect(sendTransactions).not.toHaveBeenCalled();
});

describe('verified contract deployment and board registry', () => {
  const wasm = readFileSync(resolvePath(__dirname, '../multisig-full.wasm'));
  const originalFetch = global.fetch;
  const originalSubtle = crypto.subtle;
  beforeEach(() => {
    Object.defineProperty(crypto, 'subtle', {
      configurable: true,
      value: webcrypto.subtle
    });
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => Uint8Array.from(wasm).buffer
    });
  });
  afterEach(() => {
    global.fetch = originalFetch;
    Object.defineProperty(crypto, 'subtle', {
      configurable: true,
      value: originalSubtle
    });
  });
  it('builds an unsigned deployment from exact verified upstream bytecode', async () => {
    const bytes = await loadBytecode();
    expect(Buffer.from(bytes)).toEqual(wasm);
    const tx = await createDeploymentTransaction(user, 'local');
    expect(tx.sender.toBech32()).toBe(user);
    expect(tx.receiver.toBech32()).toBe(Address.Zero().toBech32());
    expect(tx.gasLimit).toBe(150000000n);
    expect(tx.signature.length).toBe(0);
    expect(Buffer.from(tx.data).toString()).toContain(wasm.toString('hex'));
  });
  it('fails closed when bytecode is missing or changed', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({ ok: false });
    await expect(loadBytecode()).rejects.toThrow('unavailable');
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      arrayBuffer: async () => new Uint8Array([0]).buffer
    });
    await expect(loadBytecode()).rejects.toThrow('failed verification');
  });
  it('requires explicit deployment consent and derives the address from the tracked transaction', async () => {
    sendTransactions.mockResolvedValue('deploy-session');
    const view = render(<BoardSession {...context} />);
    fireEvent.click(screen.getByText('Deploy new board'));
    expect(screen.getByText('Initial quorum: 1')).toBeTruthy();
    expect(sendTransactions).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByText('Confirm and sign'));
    });
    await waitFor(() => expect(sendTransactions).toHaveBeenCalledTimes(1));
    transactionSessions = {
      'deploy-session': {
        transactions: [
          { sender: user, receiver: Address.Zero().toBech32(), nonce: 7 }
        ]
      }
    };
    transactionStatus = 'success';
    view.rerender(<BoardSession {...context} />);
    expect(
      screen.getByLabelText('MultiSig contract address')
    ).not.toHaveProperty('value', '');
  });
  it('loads, saves and disconnects only the active account registry rows', async () => {
    const record = { id: 1, address: user, contract };
    const foreign = { ...record, id: 2, address: target };
    registryGet.mockResolvedValue({ data: [record, foreign] });
    registryPost.mockResolvedValue({ data: record });
    registryDelete.mockResolvedValue({});
    const getToolsToken = jest.fn().mockResolvedValue('synthetic-token');
    render(
      <BoardSession
        {...context}
        toolsApi='https://tools.example.test'
        getToolsToken={getToolsToken}
      />
    );
    await act(async () => {
      fireEvent.click(screen.getByText('Load saved boards'));
    });
    expect(registryGet).toHaveBeenCalledWith('/multisig/contract', {
      baseURL: 'https://tools.example.test',
      headers: { Authorization: 'Bearer synthetic-token' }
    });
    expect(screen.getAllByText('Disconnect board')).toHaveLength(1);
    fireEvent.click(screen.getByText(contract));
    expect(screen.getByLabelText('MultiSig contract address')).toHaveProperty(
      'value',
      contract
    );
    await act(async () => {
      fireEvent.click(screen.getByText('Load board'));
    });
    await act(async () => {
      fireEvent.click(screen.getByText('Save board'));
    });
    expect(registryPost).toHaveBeenCalledWith(
      '/multisig/contract',
      { contract },
      expect.anything()
    );
    await act(async () => {
      fireEvent.click(screen.getByText('Disconnect board'));
    });
    expect(registryDelete).toHaveBeenCalledWith(
      '/multisig/contract/1',
      expect.anything()
    );
    expect(screen.queryByText('Disconnect board')).toBeNull();
    getToolsToken.mockResolvedValue(null);
    await act(async () => {
      fireEvent.click(screen.getByText('Load saved boards'));
    });
    expect(screen.getByRole('alert').textContent).toContain(
      'Could not access saved boards'
    );
    await expect(listBoards('', '')).rejects.toThrow(
      'authentication is required'
    );
  });
});

it('reviews every action in a verified batch before signing the batch', async () => {
  const grouped = {
    ...board,
    actions: [
      { ...board.actions[0], groupId: 7, signers: [] },
      { ...board.actions[0], actionId: 2, groupId: 7, signers: [] }
    ],
    groups: { 7: [1, 2] }
  };
  mockBoard(grouped);
  sendTransactions.mockResolvedValue('batch-session');
  render(<BoardSession {...context} />);
  await load();
  expect(screen.getByText('Proposal batch #7')).toBeTruthy();
  fireEvent.click(screen.getByText('Sign & perform batch'));
  expect(screen.getByText('Review MultiSig operation')).toBeTruthy();
  expect(screen.getByText(/"actionId": 2/)).toBeTruthy();
  expect(sendTransactions).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(screen.getByText('Confirm and sign'));
  });
  expect(
    Buffer.from(sendTransactions.mock.calls[0][0][0].data).toString()
  ).toBe('signBatchAndPerform@07');
});

it('allows a nonmember to deposit native assets but never to propose or sign', async () => {
  mockBoard({
    ...board,
    role: UserRoleEnum.None,
    members: [],
    proposers: [],
    actions: []
  });
  sendTransactions.mockResolvedValue('deposit-session');
  render(<BoardSession {...context} />);
  await load();
  expect(screen.queryByText('Review proposal')).toBeNull();
  fireEvent.change(screen.getByLabelText('Amount in indivisible TOKEN units'), {
    target: { value: '25' }
  });
  fireEvent.click(screen.getByText('Review deposit'));
  expect(screen.getByText('Review MultiSig operation')).toBeTruthy();
  await act(async () => {
    fireEvent.click(screen.getByText('Confirm and sign'));
  });
  expect(sendTransactions.mock.calls[0][0][0].value).toBe(25n);
});

it('authenticates saved-board access using the active network Tools endpoint', async () => {
  networkToolsApi = 'https://tools.example.test';
  jest.mocked(refreshNativeAuthTokenLogin).mockResolvedValue('synthetic-token');
  registryGet.mockResolvedValue({ data: [{ id: 1, address: user, contract }] });
  render(<MultiSig />);
  await act(async () => {
    fireEvent.click(screen.getByText('Load saved boards'));
  });
  expect(refreshNativeAuthTokenLogin).toHaveBeenCalledWith({
    signMessageCallback: expect.any(Function),
    nativeAuthClientConfig: {
      apiAddress: networkApi,
      origin: window.location.origin
    }
  });
  expect(registryGet).toHaveBeenCalledWith('/multisig/contract', {
    baseURL: networkToolsApi,
    headers: { Authorization: 'Bearer synthetic-token' }
  });
  expect(screen.getByText(contract)).toBeTruthy();
});
