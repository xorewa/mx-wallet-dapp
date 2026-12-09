import { CodeMetadata, Token, TokenTransfer } from '@multiversx/sdk-core';
import {
  Address,
  ApiNetworkProvider,
  FullMultisigAction,
  MultisigActionEnum,
  ChangeQuorum,
  AddBoardMember,
  AddProposer,
  RemoveUser,
  UserRoleEnum
} from 'lib/sdkCore';
import { mockBoard } from './mockBoard';
import * as boardModule from '../board';
import {
  availableActions,
  availableBatchActions,
  readGroup,
  canPropose,
  Operation,
  prepareOperation,
  serializeReview,
  validateOperation
} from '../operations';

const contract = Address.newFromHex(
  '00000000000000000500' + '01'.repeat(22)
).toBech32();
const signer = Address.newFromHex('02'.repeat(32));
const another = Address.newFromHex('03'.repeat(32));
const outsider = Address.newFromHex('04'.repeat(32));
const user = signer.toBech32();
const target = outsider.toBech32();
const newTarget = Address.newFromHex('05'.repeat(32)).toBech32();
const action: FullMultisigAction = {
  actionId: 1,
  groupId: 0,
  signers: [signer],
  actionData: new ChangeQuorum(1)
};
const board: boardModule.Board = {
  multisigAddress: contract,
  quorum: 1,
  members: [user, another.toBech32()],
  proposers: [target],
  actions: [action],
  role: UserRoleEnum.BoardMember
};

const context = {
  board,
  apiAddress: 'http://localhost:3000',
  chainId: 'local',
  userAddress: user,
  hrp: 'erd'
};

afterEach(() => jest.restoreAllMocks());

describe('MultiSig authorization and review', () => {
  it('allows only board members to sign or unsign, and only quorum-approved actions to perform', () => {
    expect(availableActions(board, action, user)).toEqual([
      'unsign',
      'perform'
    ]);
    expect(availableActions(board, { ...action, signers: [] }, user)).toEqual([
      'sign',
      'signAndPerform',
      'discard'
    ]);
    expect(
      availableActions(
        { ...board, quorum: 2 },
        { ...action, signers: [signer, outsider, signer] },
        user
      )
    ).toEqual(['unsign']);
    expect(
      availableActions(
        { ...board, role: UserRoleEnum.Proposer },
        action,
        target
      )
    ).toEqual(['perform']);
    expect(
      availableActions({ ...board, role: UserRoleEnum.None }, action, user)
    ).toEqual([]);
    expect(availableActions({ ...board, members: [] }, action, user)).toEqual(
      []
    );
    expect(availableActions({ ...board, quorum: 0 }, action, user)).toEqual([
      'unsign'
    ]);
    expect(availableActions(board, { ...action, groupId: 1 }, user)).toEqual(
      []
    );
  });

  it('restricts signing to completely inspectable standalone proposals', () => {
    for (const actionData of [
      new AddBoardMember(another),
      new AddProposer(another),
      new RemoveUser(another)
    ]) {
      expect(availableActions(board, { ...action, actionData }, user)).toEqual([
        'unsign',
        'perform'
      ]);
    }
    expect(
      availableActions(
        board,
        { ...action, actionData: { type: MultisigActionEnum.SendAsyncCall } },
        user
      )
    ).toEqual([]);
    const transfer = {
      type: MultisigActionEnum.SendTransferExecuteEgld,
      receiver: another,
      amount: 1n,
      functionName: '',
      arguments: []
    };
    const transferWithCall = { ...transfer, functionName: 'call' };
    const incompleteCall = {
      type: MultisigActionEnum.SendTransferExecuteEgld,
      functionName: 'call',
      arguments: []
    };
    const transferWithArguments = {
      ...transfer,
      arguments: [new Uint8Array([1])]
    };
    expect(
      availableActions(board, { ...action, actionData: transfer }, user)
    ).toEqual(['unsign', 'perform']);
    expect(
      availableActions(board, { ...action, actionData: transferWithCall }, user)
    ).toEqual(['unsign', 'perform']);
    expect(
      availableActions(board, { ...action, actionData: incompleteCall }, user)
    ).toEqual([]);
    expect(
      availableActions(
        board,
        {
          ...action,
          actionData: transferWithArguments
        },
        user
      )
    ).toEqual([]);
    expect(serializeReview({ amount: 1n })).toContain('"1"');
  });

  it('reviews typed ESDT, async and contract-source proposals without hiding payload bytes', () => {
    const args = [new Uint8Array([0x00, 0xff])];
    const call = { receiver: another, functionName: 'call', arguments: args };
    const source = {
      sourceContract: Address.newFromBech32(contract),
      amount: 1n,
      codeMetadata: new CodeMetadata(true, true),
      arguments: args
    };
    const candidates = [
      {
        type: MultisigActionEnum.SendTransferExecuteEsdt,
        ...call,
        tokens: [
          new TokenTransfer({
            token: new Token({ identifier: 'TOK-abcdef' }),
            amount: 1n
          })
        ]
      },
      { type: MultisigActionEnum.SendAsyncCall, ...call, amount: 1n },
      { type: MultisigActionEnum.SCDeployFromSource, ...source },
      {
        type: MultisigActionEnum.SCUpgradeFromSource,
        ...source,
        destinationContract: Address.newFromHex(
          '00000000000000000500' + '02'.repeat(22)
        )
      }
    ];
    for (const actionData of candidates) {
      expect(availableActions(board, { ...action, actionData }, user)).toEqual([
        'unsign',
        'perform'
      ]);
      expect(
        availableActions(
          board,
          { ...action, actionData: { type: actionData.type } },
          user
        )
      ).toEqual([]);
    }
    expect(
      JSON.parse(
        serializeReview({ account: another, bytes: args[0], amount: 1n })
      )
    ).toEqual({
      account: { bech32: another.toBech32(), pubkey: another.toHex() },
      bytes: '0x00ff',
      amount: '1'
    });
    expect(
      availableActions(
        board,
        { ...action, actionData: { type: MultisigActionEnum.Nothing } },
        user
      )
    ).toEqual([]);
  });

  it('checks the role and actual membership', () => {
    expect(canPropose(board, user)).toBe(true);
    expect(canPropose({ ...board, role: UserRoleEnum.Proposer }, target)).toBe(
      true
    );
    expect(canPropose({ ...board, role: UserRoleEnum.Proposer }, user)).toBe(
      false
    );
    expect(canPropose({ ...board, role: UserRoleEnum.None }, user)).toBe(false);
    expect(() =>
      validateOperation({ ...board, role: UserRoleEnum.None }, user, 'erd', {
        kind: 'addMember',
        target,
        value: ''
      })
    ).toThrow('Only board members');
  });

  it('validates action IDs, permissions, addresses, amounts, quorum and removal safety', () => {
    expect(() =>
      validateOperation(board, user, 'erd', { kind: 'sign', actionId: 1 })
    ).toThrow('not available');
    expect(() =>
      validateOperation(board, user, 'erd', { kind: 'unsign', actionId: 2 })
    ).toThrow('not available');
    for (const value of ['', '0', '-1', '1.1', '3']) {
      expect(() =>
        validateOperation(board, user, 'erd', {
          kind: 'changeQuorum',
          value,
          target: ''
        })
      ).toThrow();
    }
    for (const kind of ['addMember', 'addProposer'] as const) {
      for (const duplicate of [user, target]) {
        expect(() =>
          validateOperation(board, user, 'erd', {
            kind,
            target: duplicate,
            value: ''
          })
        ).toThrow('already exists');
      }
    }
    for (const t of ['invalid', Address.Zero().toBech32()]) {
      expect(() =>
        validateOperation(board, user, 'erd', {
          kind: 'addMember',
          target: t,
          value: ''
        })
      ).toThrow();
    }
    expect(() =>
      validateOperation(board, user, 'other', {
        kind: 'addMember',
        target,
        value: ''
      })
    ).toThrow();
    expect(() =>
      validateOperation(board, user, 'erd', {
        kind: 'transfer',
        target,
        value: '0'
      })
    ).toThrow();
    expect(() =>
      validateOperation(board, user, 'erd', {
        kind: 'removeUser',
        target: Address.newFromHex('05'.repeat(32)).toBech32(),
        value: ''
      })
    ).toThrow('not a board member');
    expect(() =>
      validateOperation({ ...board, quorum: 2 }, user, 'erd', {
        kind: 'removeUser',
        target: user,
        value: ''
      })
    ).toThrow('Lower the quorum');
    expect(() =>
      validateOperation(board, user, 'erd', {
        kind: 'removeUser',
        target,
        value: ''
      })
    ).not.toThrow();
  });
});

describe('MultiSig unsigned transactions', () => {
  beforeEach(() => {
    mockBoard(board);
    jest
      .spyOn(ApiNetworkProvider.prototype, 'estimateTransactionCost')
      .mockResolvedValue({ gasLimit: 6000000 } as Awaited<
        ReturnType<ApiNetworkProvider['estimateTransactionCost']>
      >);
  });

  it('fails closed if board state changes before confirmation', async () => {
    mockBoard({ ...board, quorum: 2 });
    await expect(
      prepareOperation({
        ...context,
        operation: { kind: 'unsign', actionId: 1 }
      })
    ).rejects.toThrow('board has changed');
  });

  it.each<[Operation, string]>([
    [
      { kind: 'addMember', target: newTarget, value: '' },
      'proposeAddBoardMember'
    ],
    [
      { kind: 'addProposer', target: newTarget, value: '' },
      'proposeAddProposer'
    ],
    [{ kind: 'removeUser', target, value: '' }, 'proposeRemoveUser'],
    [{ kind: 'changeQuorum', target: '', value: '2' }, 'proposeChangeQuorum'],
    [
      { kind: 'transfer', target, value: '1000000000000000000' },
      'proposeTransferExecute'
    ],
    [{ kind: 'unsign', actionId: 1 }, 'unsign'],
    [{ kind: 'perform', actionId: 1 }, 'performAction']
  ])(
    'builds the intended SDK transaction without signing or broadcasting',
    async (operation, endpoint) => {
      const tx = await prepareOperation({ ...context, operation });
      expect(tx.sender.toBech32()).toBe(user);
      expect(tx.receiver.toBech32()).toBe(contract);
      expect(tx.chainID).toBe('local');
      expect(tx.gasLimit).toBe(6000000n);
      expect(Buffer.from(tx.data).toString().split('@')[0]).toBe(endpoint);
      expect(tx.value).toBe(0n);
      expect(tx.signature.length).toBe(0);
    }
  );

  it('builds a sign action when the member has not signed', async () => {
    const unsignedBoard = { ...board, actions: [{ ...action, signers: [] }] };
    mockBoard(unsignedBoard);
    const tx = await prepareOperation({
      ...context,
      board: unsignedBoard,
      operation: { kind: 'sign', actionId: 1 }
    });
    expect(Buffer.from(tx.data).toString()).toBe('sign@01');
  });

  it('rejects a zero gas estimate', async () => {
    jest
      .spyOn(ApiNetworkProvider.prototype, 'estimateTransactionCost')
      .mockResolvedValue({ gasLimit: 0 } as Awaited<
        ReturnType<ApiNetworkProvider['estimateTransactionCost']>
      >);
    await expect(
      prepareOperation({
        ...context,
        operation: { kind: 'unsign', actionId: 1 }
      })
    ).rejects.toThrow('valid gas estimate');
  });

  it('surfaces a gas estimation failure without creating a transaction', async () => {
    jest
      .spyOn(ApiNetworkProvider.prototype, 'estimateTransactionCost')
      .mockRejectedValue(new Error('gas estimation failed'));
    await expect(
      prepareOperation({
        ...context,
        operation: { kind: 'unsign', actionId: 1 }
      })
    ).rejects.toThrow('Failed to estimate gas limit');
  });
});

describe('MultiSig batches and additional actions', () => {
  const unsignedGroup = {
    ...board,
    actions: [
      { ...action, groupId: 7, signers: [] },
      {
        ...action,
        actionId: 2,
        groupId: 7,
        signers: [],
        actionData: new AddBoardMember(outsider)
      }
    ],
    groups: { 7: [1, 2] }
  };
  beforeEach(() => {
    jest
      .spyOn(ApiNetworkProvider.prototype, 'estimateTransactionCost')
      .mockResolvedValue({ gasLimit: 6000000 } as Awaited<
        ReturnType<ApiNetworkProvider['estimateTransactionCost']>
      >);
  });
  it('only exposes group controls for a complete verified group and correct roles', () => {
    expect(readGroup(unsignedGroup, 7)).toEqual(unsignedGroup.actions);
    expect(availableBatchActions(unsignedGroup, 7, user)).toEqual([
      'signBatch',
      'signBatchAndPerform',
      'discardBatch'
    ]);
    expect(
      availableBatchActions(
        { ...unsignedGroup, groups: { 7: [1, 2, 3] } },
        7,
        user
      )
    ).toEqual([]);
    expect(
      availableBatchActions(
        { ...unsignedGroup, groups: { 7: [1, 1] } },
        7,
        user
      )
    ).toEqual([]);
    expect(
      availableBatchActions(
        { ...unsignedGroup, role: UserRoleEnum.None },
        7,
        user
      )
    ).toEqual([]);
    expect(
      availableBatchActions(
        { ...unsignedGroup, role: UserRoleEnum.Proposer },
        7,
        target
      )
    ).toEqual(['discardBatch']);
    const signed = {
      ...unsignedGroup,
      actions: unsignedGroup.actions.map((item) => ({
        ...item,
        signers: [signer]
      }))
    };
    expect(availableBatchActions(signed, 7, user)).toEqual([
      'unsignBatch',
      'performBatch'
    ]);
    expect(availableBatchActions({ ...signed, quorum: 2 }, 7, user)).toEqual([
      'unsignBatch'
    ]);
  });
  it.each([
    ['signBatch', 'signBatch@07'],
    ['signBatchAndPerform', 'signBatchAndPerform@07'],
    ['discardBatch', 'discardBatch@01@02'],
    ['unsignBatch', 'unsignBatch@07'],
    ['performBatch', 'performBatch@07']
  ] as const)(
    'prepares exact SDK %s data for the complete group',
    async (kind, payload) => {
      const tested = ['unsignBatch', 'performBatch'].includes(kind)
        ? {
            ...unsignedGroup,
            actions: unsignedGroup.actions.map((item) => ({
              ...item,
              signers: [signer]
            }))
          }
        : unsignedGroup;
      mockBoard(tested);
      const tx = await prepareOperation({
        ...context,
        board: tested,
        operation: { kind, groupId: 7 }
      });
      expect(Buffer.from(tx.data).toString()).toBe(payload);
      expect(tx.signature.length).toBe(0);
    }
  );
  it('rejects a batch that becomes incomplete', async () => {
    mockBoard({ ...unsignedGroup, groups: { 7: [1, 2, 3] } });
    await expect(
      prepareOperation({
        ...context,
        board: unsignedGroup,
        operation: { kind: 'signBatch', groupId: 7 }
      })
    ).rejects.toThrow('board has changed');
    expect(() =>
      validateOperation(unsignedGroup, user, 'erd', {
        kind: 'performBatch',
        groupId: 7
      })
    ).toThrow('not available');
  });
  it.each([
    ['signAndPerform', 'signAndPerform@01'],
    ['discard', 'discardAction@01']
  ] as const)(
    'prepares %s after a complete action review',
    async (kind, payload) => {
      const tested = { ...board, actions: [{ ...action, signers: [] }] };
      mockBoard(tested);
      const tx = await prepareOperation({
        ...context,
        board: tested,
        operation: { kind, actionId: 1 }
      });
      expect(Buffer.from(tx.data).toString()).toBe(payload);
    }
  );
  it('deposits funds using the contract endpoint without requiring the depositor to be a signer', async () => {
    const tested = { ...board, role: UserRoleEnum.None };
    mockBoard(tested);
    const tx = await prepareOperation({
      ...context,
      board: tested,
      operation: { kind: 'deposit', target: '', value: '25' }
    });
    expect(tx.receiver.toBech32()).toBe(contract);
    expect(tx.value).toBe(25n);
    expect(Buffer.from(tx.data).toString()).toBe('deposit');
    expect(() =>
      validateOperation(tested, user, 'erd', {
        kind: 'deposit',
        target: '',
        value: '0'
      })
    ).toThrow();
  });
});
