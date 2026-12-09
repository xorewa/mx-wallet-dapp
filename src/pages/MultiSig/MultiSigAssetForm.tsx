import { FormEvent, useRef, useEffect, useState } from 'react';
import {
  readBoardAssets,
  AssetOperation,
  BatchItem,
  BoardAsset,
  TokenRow
} from './assetOperations';
const card = 'rounded-[14px] border border-canopy-line bg-canopy-bg2 p-5';
const button =
  'rounded-lg border border-canopy-line px-3 py-2 text-sm hover:border-brand disabled:opacity-50';
const field = 'w-full rounded-lg bg-canopy-bg3 p-2';
type Props = {
  apiAddress: string;
  boardAddress: string;
  userAddress: string;
  currency: string;
  canPropose: boolean;
  disabled: boolean;
  onReview: (operation: AssetOperation) => void;
};
export const MultiSigAssetForm = ({
  apiAddress,
  boardAddress,
  userAddress,
  currency,
  canPropose,
  disabled,
  onReview
}: Props) => {
  const [kind, setKind] = useState<BatchItem['kind']>('tokenDeposit');
  const [batch, setBatch] = useState<BatchItem[]>([]);
  const [rows, setRows] = useState<TokenRow[]>([
    { identifier: '', amount: '' }
  ]);
  const [target, setTarget] = useState('');
  const [native, setNative] = useState('0');
  const [functionName, setFunctionName] = useState('');
  const [args, setArgs] = useState('');
  const [gas, setGas] = useState('');
  const [boardAssets, setBoardAssets] = useState<{
    balance: string;
    tokens: BoardAsset[];
  }>();
  const [walletAssets, setWalletAssets] = useState<{
    balance: string;
    tokens: BoardAsset[];
  }>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(true);
  const loadLock = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const load = async (own: boolean) => {
    if (loadLock.current) return;
    loadLock.current = true;
    setLoading(true);
    setError('');
    try {
      const data = await readBoardAssets(
        apiAddress,
        own ? userAddress : boardAddress
      );
      if (!active.current) return;
      if (own) setWalletAssets(data);
      else setBoardAssets(data);
    } catch {
      if (active.current)
        setError('Unable to load assets. Refresh before continuing.');
    } finally {
      loadLock.current = false;
      if (active.current) setLoading(false);
    }
  };
  const assets = kind === 'tokenDeposit' ? walletAssets : boardAssets;
  const build = (): BatchItem => {
    const functionArguments =
      args === '' ? [] : args.split('\n').map((arg) => arg.trim());
    if (kind === 'nativeTransfer') return { kind, target, value: native };
    if (kind === 'contractCall')
      return {
        kind,
        target,
        value: native,
        functionName,
        functionArguments,
        executionGas: gas
      };
    return {
      kind,
      target,
      tokens: rows,
      ...(kind === 'tokenTransfer'
        ? { functionName, functionArguments, executionGas: gas }
        : {})
    };
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onReview(build());
  };
  const addBatchItem = () => {
    if (kind === 'tokenDeposit' || batch.length >= 20) return;
    setBatch((previous) => [...previous, build()]);
  };
  return (
    <section className={card}>
      <h2 className='text-lg font-semibold'>Assets and contract proposals</h2>
      <div className='flex gap-2 flex-wrap mt-3'>
        <button
          type='button'
          className={button}
          disabled={disabled || loading}
          onClick={() => void load(false)}
        >
          Load board assets
        </button>
        <button
          type='button'
          className={button}
          disabled={disabled || loading}
          onClick={() => void load(true)}
        >
          Load wallet assets
        </button>
      </div>
      {boardAssets && (
        <div className='mt-3'>
          <h3 className='font-medium'>Board assets</h3>
          <p>
            {boardAssets.balance} atomic {currency} units
          </p>
          {boardAssets.tokens.map((asset) => (
            <p key={asset.identifier} className='break-all text-sm'>
              {asset.name ?? asset.identifier} ({asset.identifier}) ·{' '}
              {asset.balance ??
                (asset.type === 'NonFungibleESDT' ? '1' : 'Unavailable')}{' '}
              {asset.drwa?.regulated ? '· Regulated DRWA token' : ''}
            </p>
          ))}
        </div>
      )}
      {walletAssets && (
        <div className='mt-3'>
          <h3 className='font-medium'>Wallet assets</h3>
          <p>
            {walletAssets.balance} atomic {currency} units
          </p>
          {walletAssets.tokens.map((asset) => (
            <p key={asset.identifier} className='break-all text-sm'>
              {asset.name ?? asset.identifier} ({asset.identifier}) ·{' '}
              {asset.balance ??
                (asset.type === 'NonFungibleESDT' ? '1' : 'Unavailable')}{' '}
              {asset.drwa?.regulated ? '· Regulated DRWA token' : ''}
            </p>
          ))}
        </div>
      )}
      {error && <p role='alert'>{error}</p>}
      <form className='mt-3 border-t border-canopy-line pt-3' onSubmit={submit}>
        <label htmlFor='asset-proposal-kind'>Asset operation</label>
        <select
          id='asset-proposal-kind'
          className={field}
          disabled={disabled}
          value={kind}
          onChange={(event) => {
            setKind(event.target.value as BatchItem['kind']);
            setRows([{ identifier: '', amount: '' }]);
            setTarget('');
            setFunctionName('');
            setArgs('');
            setGas('');
          }}
        >
          <option value='tokenDeposit'>Deposit ESDT / NFT / SFT</option>
          {canPropose && (
            <>
              <option value='tokenTransfer'>
                Propose ESDT / NFT / SFT transfer
              </option>
              <option value='contractCall'>Propose smart contract call</option>
              <option value='nativeTransfer'>Propose native transfer</option>
            </>
          )}
        </select>
        {kind !== 'tokenDeposit' && (
          <>
            <label htmlFor='asset-proposal-target' className='block mt-3'>
              Recipient or contract address
            </label>
            <input
              id='asset-proposal-target'
              className={field}
              value={target}
              required
              disabled={disabled}
              onChange={(event) => setTarget(event.target.value)}
            />
          </>
        )}
        {kind === 'contractCall' || kind === 'nativeTransfer' ? (
          <>
            <label htmlFor='asset-native' className='block mt-3'>
              Native amount (atomic units)
            </label>
            <input
              id='asset-native'
              className={field}
              value={native}
              required
              disabled={disabled}
              onChange={(event) => setNative(event.target.value)}
            />
          </>
        ) : (
          <>
            {rows.map((row, index) => (
              <div key={index} className='mt-3 grid gap-2 sm:grid-cols-2'>
                <div>
                  <label htmlFor={'asset-token-' + index}>
                    Token identifier {index + 1}
                  </label>
                  <input
                    id={'asset-token-' + index}
                    list='board-asset-identifiers'
                    className={field}
                    value={row.identifier}
                    required
                    disabled={disabled}
                    onChange={(event) =>
                      setRows((previous) =>
                        previous.map((item, i) =>
                          i === index
                            ? { ...item, identifier: event.target.value }
                            : item
                        )
                      )
                    }
                  />
                </div>
                <div>
                  <label htmlFor={'asset-amount-' + index}>
                    Atomic amount {index + 1}
                  </label>
                  <input
                    id={'asset-amount-' + index}
                    className={field}
                    value={row.amount}
                    required
                    inputMode='numeric'
                    disabled={disabled}
                    onChange={(event) =>
                      setRows((previous) =>
                        previous.map((item, i) =>
                          i === index
                            ? { ...item, amount: event.target.value }
                            : item
                        )
                      )
                    }
                  />
                </div>
                {rows.length > 1 && (
                  <button
                    type='button'
                    className={button}
                    disabled={disabled}
                    onClick={() =>
                      setRows((previous) =>
                        previous.filter((_, i) => i !== index)
                      )
                    }
                  >
                    Remove token {index + 1}
                  </button>
                )}
              </div>
            ))}
            <datalist id='board-asset-identifiers'>
              {assets?.tokens.map((asset) => (
                <option key={asset.identifier} value={asset.identifier}>
                  {asset.name}
                </option>
              ))}
            </datalist>
            <button
              type='button'
              className={button + ' mt-3'}
              disabled={disabled || rows.length >= 100}
              onClick={() =>
                setRows((previous) => [
                  ...previous,
                  { identifier: '', amount: '' }
                ])
              }
            >
              Add token payment
            </button>
          </>
        )}
        {kind !== 'tokenDeposit' && kind !== 'nativeTransfer' && (
          <div className='mt-3'>
            <label htmlFor='asset-endpoint'>
              Contract endpoint {kind === 'tokenTransfer' ? '(optional)' : ''}
            </label>
            <input
              id='asset-endpoint'
              className={field}
              value={functionName}
              required={kind === 'contractCall'}
              disabled={disabled}
              onChange={(event) => setFunctionName(event.target.value)}
            />
            <label htmlFor='asset-arguments' className='block mt-2'>
              Arguments (one hex-encoded argument per line)
            </label>
            <textarea
              id='asset-arguments'
              className={field}
              value={args}
              disabled={disabled}
              onChange={(event) => setArgs(event.target.value)}
            />
            <label htmlFor='asset-gas' className='block mt-2'>
              Execution gas limit {kind === 'tokenTransfer' ? '(optional)' : ''}
            </label>
            <input
              id='asset-gas'
              className={field}
              value={gas}
              inputMode='numeric'
              required={kind === 'contractCall'}
              disabled={disabled}
              onChange={(event) => setGas(event.target.value)}
            />
          </div>
        )}
        <button
          type='submit'
          className='rounded-lg bg-brand px-4 py-2 mt-3 font-semibold text-neutral-900 disabled:opacity-50'
          disabled={disabled}
        >
          Review asset operation
        </button>
        {canPropose && kind !== 'tokenDeposit' && (
          <button
            className={button + ' ml-2'}
            type='button'
            disabled={disabled || batch.length >= 20}
            onClick={(event) => {
              if (event.currentTarget.form?.reportValidity()) addBatchItem();
            }}
          >
            Add to proposal batch
          </button>
        )}
      </form>
      {batch.length > 0 && (
        <section className='mt-3 border-t border-canopy-line pt-3'>
          <h3 className='font-semibold'>Proposal batch ({batch.length})</h3>
          {batch.map((item, index) => (
            <div key={index} className='mt-2'>
              <pre className='whitespace-pre-wrap break-all text-xs'>
                {JSON.stringify(item, null, 2)}
              </pre>
              <button
                className={button}
                type='button'
                disabled={disabled}
                onClick={() =>
                  setBatch((previous) => previous.filter((_, i) => i !== index))
                }
              >
                Remove batch action {index + 1}
              </button>
            </div>
          ))}
          <button
            className={button + ' mt-3'}
            type='button'
            disabled={disabled || batch.length < 2 || !canPropose}
            onClick={() => onReview({ kind: 'assetBatch', actions: batch })}
          >
            Review proposal batch
          </button>
        </section>
      )}
    </section>
  );
};
