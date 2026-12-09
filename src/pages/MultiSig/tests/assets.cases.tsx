import { SendTransferExecuteEsdt } from '@multiversx/sdk-core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  Address,
  MultisigActionEnum,
  UserRoleEnum,
  SmartContractTransactionsFactory,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import {
  readBoardAssets,
  checkTokenPayments,
  toTokenTransfers,
  validateAssetOperation,
  prepareAssetOperation,
  AssetOperation
} from '../assetOperations';
import { multisigAbi, Board } from '../board';
import { mockBoard } from './mockBoard';
import { registryGet as get } from './mockHttp';
import { MultiSigAssetForm } from '../MultiSigAssetForm';
import { prepareOperation } from '../operations';

const sender = Address.newFromHex('01'.repeat(32));
const contract = Address.newFromHex('00000000000000000500' + '02'.repeat(22));
const receiver = Address.newFromHex('03'.repeat(32));
const target = Address.newFromHex('00000000000000000500' + '04'.repeat(22));
const token = { identifier: 'TOK-abcdef', amount: '100' };
const nft = { identifier: 'ART-abcdef-01', amount: '1' };
const apiAddress = 'http://localhost:3000';
const factory = new SmartContractTransactionsFactory({
  config: new TransactionsFactoryConfig({ chainID: 'local' }),
  abi: multisigAbi,
  gasLimitEstimator: { estimateGasLimit: async () => 6000000n }
});
const prepare = (operation: AssetOperation) =>
  prepareAssetOperation({ operation, sender, contract, factory, apiAddress });
const onReview = jest.fn();
const props = {
  apiAddress,
  boardAddress: contract.toBech32(),
  userAddress: sender.toBech32(),
  currency: 'EGLD',
  canPropose: true,
  disabled: false,
  onReview
};
describe('MultiSig asset transactions', () => {
  beforeEach(() => {
    get.mockReset();
    jest.clearAllMocks();
    get.mockImplementation(async (url: string) => {
      if (url.endsWith('/' + token.identifier))
        return { data: { identifier: token.identifier, balance: '1000' } };
      if (url.endsWith('/' + nft.identifier))
        return {
          data: { identifier: nft.identifier, type: 'NonFungibleESDT' }
        };
      if (url.endsWith('/tokens'))
        return {
          data: [
            { identifier: token.identifier, name: 'Token', balance: '1000' }
          ]
        };
      if (url.endsWith('/nfts'))
        return {
          data: [
            { identifier: nft.identifier, type: 'NonFungibleESDT', name: 'NFT' }
          ]
        };
      return { data: { balance: '2000' } };
    });
  });
  afterEach(() => get.mockReset());
  it('prepares canonical fungible and NFT/SFT token payments', () => {
    const [fungible, nonfungible] = toTokenTransfers([token, nft]);
    expect(fungible.token.identifier).toBe(token.identifier);
    expect(fungible.token.nonce).toBe(0n);
    expect(fungible.amount).toBe(100n);
    expect(nonfungible.token.identifier).toBe('ART-abcdef');
    expect(nonfungible.token.nonce).toBe(1n);
    for (const rows of [
      [],
      [{ identifier: 'bad', amount: '20' }],
      [{ ...token, amount: '0' }],
      [token, token],
      [{ identifier: 'ART-abcdef-00', amount: '1' }],
      [{ identifier: 'EGLD-000000', amount: '1' }]
    ])
      expect(() => toTokenTransfers(rows)).toThrow();
  });
  it('encodes actual SDK deposits for ordinary ESDT and NFT', async () => {
    const tx = await prepare({
      kind: 'tokenDeposit',
      target: '',
      tokens: [token]
    });
    expect(tx.receiver.toBech32()).toBe(contract.toBech32());
    expect(Buffer.from(tx.data).toString()).toBe(
      'ESDTTransfer@544f4b2d616263646566@64@6465706f736974'
    );
    const nftTx = await prepare({
      kind: 'tokenDeposit',
      target: '',
      tokens: [nft]
    });
    expect(nftTx.receiver.toBech32()).toBe(sender.toBech32());
    expect(Buffer.from(nftTx.data).toString()).toBe(
      'ESDTNFTTransfer@4152542d616263646566@01@01@' +
        contract.toHex() +
        '@6465706f736974'
    );
    expect(get).toHaveBeenCalledWith(
      apiAddress + '/accounts/' + sender.toBech32() + '/nfts/' + nft.identifier
    );
  });
  it('uses the multisig ABI List<EsdtTokenPayment> and real function bytes, not double-hex encoding', async () => {
    const tx = await prepare({
      kind: 'tokenTransfer',
      target: receiver.toBech32(),
      tokens: [token]
    });
    expect(tx.receiver.toBech32()).toBe(contract.toBech32());
    expect(tx.value).toBe(0n);
    expect(Buffer.from(tx.data).toString()).toBe(
      'proposeTransferExecuteEsdt@' +
        receiver.toHex() +
        '@0000000a544f4b2d61626364656600000000000000000000000164@'
    );
    const call = await prepare({
      kind: 'tokenTransfer',
      target: target.toBech32(),
      tokens: [token],
      functionName: 'receive',
      functionArguments: ['abcd'],
      executionGas: '20000000'
    });
    expect(Buffer.from(call.data).toString()).toMatch(
      /@010000000001312d00@72656365697665@abcd$/
    );
    expect(get).toHaveBeenCalledWith(
      apiAddress +
        '/accounts/' +
        contract.toBech32() +
        '/tokens/' +
        token.identifier
    );
  });
  it('uses the ABI Option<u64> and variadic raw arguments for async calls', async () => {
    const operation = {
      kind: 'contractCall',
      target: target.toBech32(),
      value: '0',
      functionName: 'call',
      functionArguments: ['abcd'],
      executionGas: '20000000'
    } as const;
    const tx = await prepare({ ...operation, functionArguments: ['abcd'] });
    expect(Buffer.from(tx.data).toString()).toBe(
      'proposeAsyncCall@' +
        target.toHex() +
        '@@010000000001312d00@63616c6c@abcd'
    );
    for (const invalid of [
      { ...operation, functionName: 'ESDTTransfer' },
      { ...operation, functionName: '' },
      { ...operation, executionGas: '700000000' },
      { ...operation, executionGas: '' },
      { ...operation, target: receiver.toBech32() },
      { ...operation, value: '-1' },
      { ...operation, functionArguments: ['abc'] }
    ])
      expect(() =>
        validateAssetOperation(
          { ...invalid, functionArguments: [...invalid.functionArguments] },
          'erd'
        )
      ).toThrow();
  });
  it('encodes a heterogeneous proposal batch with native and token actions', async () => {
    const native = {
      kind: 'nativeTransfer',
      target: receiver.toBech32(),
      value: '1'
    } as const;
    const esdt: AssetOperation = {
      kind: 'tokenTransfer',
      target: receiver.toBech32(),
      tokens: [token]
    };
    const tx = await prepare({ kind: 'assetBatch', actions: [native, esdt] });
    expect(Buffer.from(tx.data).toString()).toBe(
      'proposeBatch@05' +
        receiver.toHex() +
        '0000000101000000000000000000' +
        '@06' +
        receiver.toHex() +
        '000000010000000a544f4b2d61626364656600000000000000000000000164000000000000000000'
    );
    const direct = await prepare(native);
    expect(Buffer.from(direct.data).toString()).toBe(
      'proposeTransferExecute@' + receiver.toHex() + '@01@'
    );
    await expect(
      prepare({ kind: 'assetBatch', actions: [esdt] })
    ).rejects.toThrow('between 2 and 20');
    await expect(
      prepare({
        kind: 'assetBatch',
        actions: [native, { ...esdt, kind: 'tokenDeposit' }]
      })
    ).rejects.toThrow('between 2 and 20');
    get.mockResolvedValueOnce({
      data: { identifier: token.identifier, balance: '150' }
    });
    await expect(
      prepare({ kind: 'assetBatch', actions: [esdt, esdt] })
    ).rejects.toThrow('exceeds');
  });
  it('queues, reviews and removes individually reviewed batch items', () => {
    render(<MultiSigAssetForm {...props} />);
    fireEvent.change(screen.getByLabelText('Asset operation'), {
      target: { value: 'nativeTransfer' }
    });
    fireEvent.change(screen.getByLabelText('Recipient or contract address'), {
      target: { value: receiver.toBech32() }
    });
    fireEvent.change(screen.getByLabelText('Native amount (atomic units)'), {
      target: { value: '1' }
    });
    fireEvent.click(screen.getByText('Add to proposal batch'));
    expect(screen.getByText('Review proposal batch')).toHaveProperty(
      'disabled',
      true
    );
    fireEvent.click(screen.getByText('Add to proposal batch'));
    fireEvent.click(screen.getByText('Review proposal batch'));
    const action = {
      kind: 'nativeTransfer',
      target: receiver.toBech32(),
      value: '1'
    };
    expect(onReview).toHaveBeenCalledWith({
      kind: 'assetBatch',
      actions: [action, action]
    });
    fireEvent.click(screen.getByText('Remove batch action 1'));
    expect(screen.getByText('Review proposal batch')).toHaveProperty(
      'disabled',
      true
    );
  });
  it('fails closed for insufficient balances, stale token identifiers and globally paused DRWA tokens', async () => {
    const transfers = toTokenTransfers([token]);
    get.mockResolvedValueOnce({
      data: { identifier: token.identifier, balance: '1' }
    });
    await expect(
      checkTokenPayments(apiAddress, sender.toBech32(), transfers)
    ).rejects.toThrow('exceeds');
    get.mockResolvedValueOnce({
      data: { identifier: 'OTHER-abcdef', balance: '100' }
    });
    await expect(
      checkTokenPayments(apiAddress, sender.toBech32(), transfers)
    ).rejects.toThrow('exceeds');
    get.mockResolvedValueOnce({
      data: {
        identifier: token.identifier,
        balance: '100',
        drwa: { regulated: true, globalPause: true }
      }
    });
    await expect(
      checkTokenPayments(apiAddress, sender.toBech32(), transfers)
    ).rejects.toThrow('globally paused');
  });
  it('rechecks globally paused token policy at execution of a pre-existing proposal', async () => {
    const board: Board = {
      multisigAddress: contract.toBech32(),
      quorum: 1,
      members: [sender.toBech32()],
      proposers: [],
      role: UserRoleEnum.BoardMember,
      actions: [
        {
          actionId: 1,
          groupId: 0,
          signers: [sender],
          actionData: {
            type: MultisigActionEnum.SendTransferExecuteEsdt,
            receiver,
            tokens: toTokenTransfers([token]),
            functionName: '',
            arguments: [],
            optionalGasLimit: 0n
          } as SendTransferExecuteEsdt
        }
      ]
    };
    mockBoard(board);
    get.mockResolvedValueOnce({
      data: {
        identifier: token.identifier,
        balance: '1000',
        drwa: { regulated: true, globalPause: true }
      }
    });
    await expect(
      prepareOperation({
        board,
        operation: { kind: 'perform', actionId: 1 },
        apiAddress,
        chainId: 'local',
        userAddress: sender.toBech32(),
        hrp: 'erd'
      })
    ).rejects.toThrow('globally paused');
  });
  it('uses board permissions and real prepare path for a reviewed asset proposal', async () => {
    const board: Board = {
      multisigAddress: contract.toBech32(),
      quorum: 1,
      members: [sender.toBech32()],
      proposers: [],
      role: UserRoleEnum.BoardMember,
      actions: []
    };
    mockBoard(board);
    const context = {
      board,
      apiAddress,
      chainId: 'local',
      userAddress: sender.toBech32(),
      hrp: 'erd'
    };
    const operation = {
      kind: 'tokenTransfer',
      target: receiver.toBech32(),
      tokens: [token]
    } as AssetOperation;
    const tx = await prepareOperation({ ...context, operation });
    expect(Buffer.from(tx.data).toString()).toMatch(
      /^proposeTransferExecuteEsdt@/
    );
    const outsider = { ...board, role: UserRoleEnum.None };
    mockBoard(outsider);
    await expect(
      prepareOperation({ ...context, board: outsider, operation })
    ).rejects.toThrow('Only board members');
    await expect(
      prepareOperation({
        ...context,
        board: outsider,
        operation: { kind: 'tokenDeposit', target: '', tokens: [token] }
      })
    ).resolves.toBeTruthy();
  });
  it('rejects zero targets and validates contract calls in a batch', async () => {
    expect(() =>
      validateAssetOperation(
        {
          kind: 'nativeTransfer',
          target: Address.Zero().toBech32(),
          value: '1'
        },
        'erd'
      )
    ).toThrow('Invalid target');
    const call = {
      kind: 'contractCall',
      target: target.toBech32(),
      value: '0',
      functionName: 'call',
      functionArguments: ['abcd'],
      executionGas: '20000000'
    } as const;
    const tx = await prepare({
      kind: 'assetBatch',
      actions: [
        { ...call, functionArguments: ['abcd'] },
        { kind: 'nativeTransfer', target: receiver.toBech32(), value: '1' }
      ]
    });
    expect(Buffer.from(tx.data).toString()).toMatch(/^proposeBatch@07/);
  });
  it('presents a token transfer for review, displays regulated assets, and shows load failures', async () => {
    const { unmount } = render(<MultiSigAssetForm {...props} />);
    get.mockRejectedValueOnce(new Error('offline'));
    await act(async () =>
      fireEvent.click(screen.getByText('Load board assets'))
    );
    expect(screen.getByRole('alert').textContent).toContain('Unable to load');
    get
      .mockResolvedValueOnce({ data: { balance: '100' } })
      .mockResolvedValueOnce({
        data: [{ identifier: token.identifier, drwa: { regulated: true } }]
      })
      .mockResolvedValueOnce({
        data: [{ identifier: nft.identifier, type: 'NonFungibleESDT' }]
      });
    await act(async () =>
      fireEvent.click(screen.getByText('Load board assets'))
    );
    expect(screen.getByText(/Regulated DRWA token/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Asset operation'), {
      target: { value: 'tokenTransfer' }
    });
    fireEvent.change(screen.getByLabelText('Recipient or contract address'), {
      target: { value: receiver.toBech32() }
    });
    fireEvent.change(screen.getByLabelText('Token identifier 1'), {
      target: { value: token.identifier }
    });
    fireEvent.change(screen.getByLabelText('Atomic amount 1'), {
      target: { value: '1' }
    });
    fireEvent.click(screen.getByText('Review asset operation'));
    expect(onReview).toHaveBeenCalledWith({
      kind: 'tokenTransfer',
      target: receiver.toBech32(),
      tokens: [{ identifier: token.identifier, amount: '1' }],
      functionName: '',
      functionArguments: [],
      executionGas: ''
    });
    unmount();
  });
  it('reads board balances and lets a user review multiple token payments', async () => {
    expect(await readBoardAssets(apiAddress, contract.toBech32())).toEqual({
      balance: '2000',
      tokens: [
        { identifier: token.identifier, name: 'Token', balance: '1000' },
        { identifier: nft.identifier, type: 'NonFungibleESDT', name: 'NFT' }
      ]
    });
    render(<MultiSigAssetForm {...props} />);
    await act(async () => {
      fireEvent.click(screen.getByText('Load board assets'));
    });
    expect(screen.getByText('Board assets')).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByText('Load wallet assets'));
    });
    expect(screen.getByText('Wallet assets')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Token identifier 1'), {
      target: { value: token.identifier }
    });
    fireEvent.change(screen.getByLabelText('Atomic amount 1'), {
      target: { value: '100' }
    });
    fireEvent.click(screen.getByText('Add token payment'));
    fireEvent.change(screen.getByLabelText('Token identifier 2'), {
      target: { value: nft.identifier }
    });
    fireEvent.change(screen.getByLabelText('Atomic amount 2'), {
      target: { value: '1' }
    });
    fireEvent.click(screen.getByText('Review asset operation'));
    expect(onReview).toHaveBeenCalledWith({
      kind: 'tokenDeposit',
      target: '',
      tokens: [token, nft]
    });
    fireEvent.click(screen.getByText('Remove token 2'));
    expect(screen.queryByLabelText('Token identifier 2')).toBeNull();
  });
  it('reviews contract call details and disables proposal selections for nonmembers', () => {
    const { rerender } = render(<MultiSigAssetForm {...props} />);
    fireEvent.change(screen.getByLabelText('Asset operation'), {
      target: { value: 'contractCall' }
    });
    fireEvent.change(screen.getByLabelText('Recipient or contract address'), {
      target: { value: target.toBech32() }
    });
    fireEvent.change(screen.getByLabelText('Contract endpoint'), {
      target: { value: 'call' }
    });
    fireEvent.change(
      screen.getByLabelText('Arguments (one hex-encoded argument per line)'),
      { target: { value: 'abcd\n00' } }
    );
    fireEvent.change(screen.getByLabelText('Execution gas limit'), {
      target: { value: '20000000' }
    });
    fireEvent.click(screen.getByText('Review asset operation'));
    expect(onReview).toHaveBeenCalledWith({
      kind: 'contractCall',
      target: target.toBech32(),
      value: '0',
      functionName: 'call',
      functionArguments: ['abcd', '00'],
      executionGas: '20000000'
    });
    rerender(<MultiSigAssetForm {...props} canPropose={false} disabled />);
    expect(screen.queryByText('Propose smart contract call')).toBeNull();
    expect(screen.getByText('Review asset operation')).toHaveProperty(
      'disabled',
      true
    );
  });
});
