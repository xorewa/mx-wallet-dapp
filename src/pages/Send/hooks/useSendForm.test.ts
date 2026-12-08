import { act, renderHook, waitFor } from '@testing-library/react';
import { Address, Mnemonic, UserSigner } from 'lib/sdkCore';
import { useSendForm } from './useSendForm';

const mockAddress = new UserSigner(Mnemonic.generate().deriveKey())
  .getAddress()
  .toBech32();
const receiver = new UserSigner(Mnemonic.generate().deriveKey())
  .getAddress()
  .toBech32();
const egld = { label: 'EGLD', value: 'EGLD' };
const esdt = { label: 'TOKEN', value: 'TOK-abcdef' };
const nft = { label: 'NFT', value: 'NFT-abcdef-01' };
const paused = { label: 'DRWA', value: 'DRWA-abcdef' };
interface TokenFixture {
  identifier: string;
  balance: string;
  decimals?: number;
  nonce?: number;
  drwa?: { regulated: boolean; globalPause: boolean };
}
const mockTokens: TokenFixture[] = [
  { identifier: 'EGLD', balance: '2000000000000000000000', decimals: 18 },
  { identifier: esdt.value, balance: '12000', decimals: 1 },
  { identifier: nft.value, balance: '2', nonce: 1 },
  {
    identifier: paused.value,
    balance: '100',
    decimals: 0,
    drwa: { regulated: true, globalPause: true }
  }
];
let mockCurrentTokens: typeof mockTokens | undefined = mockTokens;
let mockStatus = 'idle';
let mockTokenId: string | undefined;
const mockSetParams = jest.fn();
const mockSend = jest.fn();
const mockPrepare = jest.fn((params) => params);
const mockGas = jest.fn(({ data }) => 50000 + data.length * 1500);
const mockTokenData = jest.fn<string, [object]>(() => 'token-payload');
const mockNftData = jest.fn<string, [object]>(() => 'nft-payload');
const mockReset = jest.fn();
jest.mock('react-router-dom', () => ({
  useSearchParams: () => [
    new URLSearchParams(
      mockTokenId === undefined ? {} : { tokenId: mockTokenId }
    ),
    mockSetParams
  ]
}));
jest.mock('lib/sdkDapp', () => ({
  getEgldLabel: () => 'EGLD',
  useGetAccountInfo: () => ({
    address: mockAddress,
    account: { nonce: 4, balance: '2000000000000000000000' }
  }),
  useGetNetworkConfig: () => ({ network: { chainId: 'T' } }),
  addressIsValid: (address: string) => {
    try {
      Address.newFromBech32(address);
      return true;
    } catch {
      return false;
    }
  },
  GAS_LIMIT: 50000,
  GAS_PRICE: 1000000000
}));
jest.mock('lib/sdkDappForm', () => ({
  prepareTransaction: (params: object) => mockPrepare(params),
  computeNftDataField: (params: object) => mockNftData(params),
  computeTokenDataField: (params: object) => mockTokenData(params),
  calculateNftGasLimit: () => 500000,
  calculateGasLimit: (params: { data: string }) => mockGas(params)
}));
jest.mock('localConstants', () => ({
  SearchParamsEnum: { tokenId: 'tokenId' }
}));
jest.mock('utils', () =>
  jest.requireActual('utils/tokens/getSelectedTokenBalance')
);
jest.mock('hooks', () => ({
  ...jest.requireActual('hooks/useDrwaTokenCheck/useDrwaTokenCheck'),
  useSendTransactions: () => ({
    sendTransactions: mockSend,
    transactionStatus: mockStatus,
    resetTransactionStatus: mockReset
  }),
  useTokenOptions: () => ({
    allTokens: mockCurrentTokens,
    getTokenOptionsByType: (type: string) =>
      !mockCurrentTokens ? [] : type === 'NFT' ? [nft] : [egld, esdt, paused],
    isLoading: !mockCurrentTokens
  })
}));

describe('Send form transaction preparation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCurrentTokens = mockTokens;
    mockStatus = 'idle';
    mockTokenId = undefined;
  });

  it('validates and confirms EGLD using exact account and gas inputs, then resets only on success', async () => {
    const { result, rerender } = renderHook(() => useSendForm());
    expect(result.current.tokenOptions.map((option) => option.isNFT)).toEqual([
      false,
      false,
      false,
      true
    ]);
    expect(result.current.rawAvailableAmount).toBe('2000');
    await act(async () => {
      await result.current.formik.setFieldValue('receiver', receiver);
      await result.current.formik.setFieldValue('amount', '1000.5');
      result.current.handleOnDataChange({
        target: { name: 'data', value: 'memo' }
      } as any);
    });
    expect(result.current.formik.values.gasLimit).toBe(56000);
    await act(async () => {
      await result.current.goToSummary();
    });
    expect(result.current.step).toBe('summary');
    expect(mockSend).not.toHaveBeenCalled();
    await act(async () => {
      await result.current.formik.submitForm();
    });
    expect(mockPrepare).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: '1000.5',
        receiver,
        sender: mockAddress,
        chainId: 'T',
        nonce: 4,
        data: 'memo',
        gasLimit: '56000'
      })
    );
    expect(mockSend).toHaveBeenCalledTimes(1);
    await act(async () => {
      mockStatus = 'fail';
      rerender();
    });
    expect(result.current.formik.values.amount).toBe('1000.5');
    await act(async () => {
      mockStatus = 'success';
      rerender();
    });
    expect(result.current.step).toBe('details');
    expect(result.current.formik.values.amount).toBe('');
  });

  it('prepares fungible and NFT payloads with the correct receiver and gas limits', async () => {
    const { result } = renderHook(() => useSendForm());
    await act(async () => {
      await result.current.handleTokenChange({ ...esdt, isNFT: false });
      await result.current.formik.setFieldValue('receiver', receiver);
      await result.current.formik.setFieldValue('amount', '5');
    });
    expect(mockTokenData).toHaveBeenCalledWith({
      tokenId: esdt.value,
      amount: '5',
      decimals: 1
    });
    expect(result.current.formik.values.data).toBe('token-payload');
    await act(async () => {
      await result.current.formik.submitForm();
    });
    expect(mockPrepare).toHaveBeenLastCalledWith(
      expect.objectContaining({
        amount: '0',
        receiver,
        data: 'token-payload',
        gasLimit: '500000'
      })
    );
    await act(async () => {
      await result.current.handleTokenChange({ ...nft, isNFT: true });
    });
    expect(result.current.formik.values.amount).toBe('2');
    expect(result.current.canEditNftAmount).toBe(true);
    expect(mockNftData).toHaveBeenCalledWith(
      expect.objectContaining({ receiver, amount: '2' })
    );
    await act(async () => {
      await result.current.formik.submitForm();
    });
    expect(mockPrepare).toHaveBeenLastCalledWith(
      expect.objectContaining({
        amount: '0',
        receiver: mockAddress,
        data: 'nft-payload'
      })
    );
    expect(mockSend).toHaveBeenCalledTimes(2);
  });

  it('blocks invalid addresses, insufficient funds, NFT self-transfers, and globally paused tokens', async () => {
    const { result } = renderHook(() => useSendForm());
    await act(async () => {
      await result.current.formik.setValues({
        ...result.current.formik.values,
        receiver: 'invalid',
        amount: '3000'
      });
      await result.current.goToSummary();
    });
    await waitFor(() =>
      expect(result.current.formik.errors.receiver).toBe('Address is invalid')
    );
    expect(result.current.formik.errors.amount).toBe('Insufficient balance');
    expect(result.current.step).toBe('details');
    await act(async () => {
      await result.current.handleTokenChange({ ...nft, isNFT: true });
      await result.current.formik.setFieldValue('receiver', mockAddress);
    });
    expect(result.current.formik.errors.receiver).toBe(
      'Receiver should be different than current account'
    );
    await act(async () => {
      await result.current.handleTokenChange({ ...paused, isNFT: false });
      await result.current.formik.setFieldValue('receiver', receiver);
      await result.current.formik.setFieldValue('amount', '1');
    });
    expect(result.current.isDrwaSendBlocked).toBe(true);
    await act(async () => {
      await result.current.goToSummary();
      await result.current.formik.submitForm();
    });
    expect(mockSend).not.toHaveBeenCalled();
    expect(result.current.step).toBe('details');
    act(() => result.current.goToDetails());
  });

  it('initializes the requested token after the token list loads and prevents non-EGLD data edits', async () => {
    mockTokenId = nft.value;
    mockCurrentTokens = undefined;
    const { result, rerender } = renderHook(() => useSendForm());
    expect(result.current.isLoading).toBe(true);
    expect(result.current.formik.values.data).toBe('');
    await act(async () => {
      mockCurrentTokens = mockTokens;
      rerender();
    });
    await waitFor(() =>
      expect(result.current.formik.values.token?.value).toBe(nft.value)
    );
    expect(result.current.formik.values.amount).toBe('2');
    expect(mockSetParams).toHaveBeenCalled();
    const previous = result.current.formik.values.data;
    act(() => {
      result.current.handleOnDataChange({
        target: { name: 'data', value: 'ignored' }
      } as any);
    });
    expect(result.current.formik.values.data).toBe(previous);
  });

  it('allows normal regulated tokens to proceed to summary', async () => {
    const active = {
      ...mockTokens[3],
      identifier: paused.value,
      drwa: { regulated: true, globalPause: false }
    };
    mockCurrentTokens = [...mockTokens.slice(0, 3), active];
    const { result } = renderHook(() => useSendForm());
    await act(async () => {
      await result.current.handleTokenChange({ ...paused, isNFT: false });
      await result.current.formik.setFieldValue('receiver', receiver);
      await result.current.formik.setFieldValue('amount', '10');
    });
    expect(result.current.drwaSendNotice).toContain('regulated DRWA token');
    expect(result.current.isDrwaSendBlocked).toBe(false);
    await act(async () => {
      await result.current.goToSummary();
    });
    expect(result.current.step).toBe('summary');
  });

  it('defaults an NFT without an explicit balance to one and handles missing tokens', () => {
    const { getSelectedTokenBalance } = jest.requireActual(
      'utils/tokens/getSelectedTokenBalance'
    );
    expect(
      getSelectedTokenBalance({
        isNFT: true,
        selectedToken: nft.value,
        tokens: [{ identifier: nft.value }]
      })
    ).toBe('1');
    expect(
      getSelectedTokenBalance({
        isNFT: false,
        selectedToken: 'missing',
        tokens: mockTokens
      })
    ).toBe('0');
    expect(
      getSelectedTokenBalance({
        isNFT: false,
        selectedToken: esdt.value,
        tokens: [{ identifier: esdt.value }]
      })
    ).toBe('0');
    const { useDrwaTokenCheck } = jest.requireActual(
      'hooks/useDrwaTokenCheck/useDrwaTokenCheck'
    );
    expect(useDrwaTokenCheck(undefined)).toEqual({
      isDrwaToken: false,
      isGloballyPaused: false,
      drwaPolicy: undefined
    });
  });

  it('uses the native default decimal scale when token metadata is incomplete', async () => {
    mockCurrentTokens = mockTokens.map((token) =>
      token.identifier === esdt.value
        ? { ...token, decimals: undefined }
        : token
    );
    const { result } = renderHook(() => useSendForm());
    await act(async () => {
      await result.current.handleTokenChange({ ...esdt, isNFT: false });
    });
    expect(mockTokenData).toHaveBeenCalledWith(
      expect.objectContaining({ tokenId: esdt.value, decimals: 18 })
    );
    expect(result.current.rawAvailableAmount).toBe('12000');
    const { getSelectedTokenBalance } = jest.requireActual(
      'utils/tokens/getSelectedTokenBalance'
    );
    expect(
      getSelectedTokenBalance({
        isNFT: false,
        selectedToken: 'EGLD',
        tokens: [{ identifier: 'EGLD' }],
        addCommas: false
      })
    ).toBe('0');
  });
});
