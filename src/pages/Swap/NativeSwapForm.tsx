import { useEffect, useRef, useState } from 'react';
import {
  useFilteredTokens,
  useFetchMaintenanceFlag,
  useSwapRoute
} from '@multiversx/sdk-dapp-swap/hooks';
import type {
  EsdtType,
  SwapRouteType,
  UserEsdtType
} from '@multiversx/sdk-dapp-swap/types';
import { useSendTransactions } from 'hooks';
import { Transaction } from 'lib/sdkCore';
import {
  atomicAmount,
  checkSwapBalances,
  displayAmount,
  NATIVE_SWAP_TOKEN,
  prepareSwapTransactions,
  SwapRequest,
  validateQuote
} from './swapQuote';

const field =
  'w-full rounded-lg border border-canopy-line bg-canopy-bg3 px-3 py-2';
const button =
  'rounded-lg bg-brand px-4 py-2 font-semibold text-neutral-900 disabled:opacity-50';
const secondary =
  'rounded-lg border border-canopy-line px-3 py-2 disabled:opacity-50';
type FormProps = {
  apiAddress: string;
  address: string;
  chainId: string;
  currency: string;
  balance: string;
  decimals: number;
};
type ReviewRequest = SwapRequest & {
  id: number;
  inputDecimals: number;
  outputDecimals: number;
};
type Review = {
  route: SwapRouteType;
  transactions: Transaction[];
  input: string;
  output: string;
  minimum: string;
  fees: string;
  createdAt: number;
};
const QuoteReview = ({
  request,
  wrappedEgld,
  onCancel,
  ...props
}: FormProps & {
  request: ReviewRequest;
  wrappedEgld?: EsdtType;
  onCancel: () => void;
}) => {
  const {
    swapRoute,
    swapRouteError,
    isSwapRouteError,
    isSwapRouteLoading,
    isAmountInLoading,
    isAmountOutLoading,
    getSwapRoute
  } = useSwapRoute({ wrappedEgld, isPollingEnabled: false });
  const { sendTransactions, transactionStatus } = useSendTransactions();
  const [review, setReview] = useState<Review>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const active = useRef(true);
  const locked = useRef(false);
  const quotedAt = useRef(0);
  useEffect(() => {
    if (swapRoute) quotedAt.current = Date.now();
  }, [swapRoute]);
  useEffect(() => {
    active.current = true;
    getSwapRoute({
      tokenInID: request.input,
      tokenOutID: request.output,
      ...(request.fixed === 'input'
        ? { amountIn: request.amount }
        : { amountOut: request.amount }),
      tolerancePercentage: request.tolerance
    });
    return () => {
      active.current = false;
    };
  }, []);
  const loading = isSwapRouteLoading || isAmountInLoading || isAmountOutLoading;
  const prepare = async () => {
    if (!swapRoute || loading || locked.current) return;
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      if (!quotedAt.current || Date.now() - quotedAt.current > 30000)
        throw new Error('Quote has expired. Request a fresh quote.');
      const quote = validateQuote(request, swapRoute);
      const transactions = prepareSwapTransactions(
        swapRoute.transactions,
        props.address,
        props.chainId
      );
      const fees = await checkSwapBalances({
        ...props,
        input: request.input,
        output: request.output,
        amount: quote.input,
        transactions
      });
      if (!active.current) return;
      setReview({
        ...quote,
        route: swapRoute,
        transactions,
        fees,
        createdAt: quotedAt.current
      });
    } catch (caught) {
      if (active.current)
        setError(
          caught instanceof Error
            ? caught.message
            : 'Could not verify this quote.'
        );
    } finally {
      locked.current = false;
      if (active.current) setBusy(false);
    }
  };
  const confirm = async () => {
    if (!review || locked.current || submitted) return;
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      if (
        Date.now() - review.createdAt > 30000 ||
        JSON.stringify(swapRoute) !== JSON.stringify(review.route)
      )
        throw new Error('Quote has changed or expired. Request a fresh quote.');
      await checkSwapBalances({
        ...props,
        input: request.input,
        output: request.output,
        amount: review.input,
        transactions: review.transactions
      });
      if (!active.current) return;
      const session = await sendTransactions(review.transactions);
      if (active.current) {
        if (!session) throw new Error('Swap was not submitted.');
        setSubmitted(true);
      }
    } catch (caught) {
      if (active.current)
        setError(
          caught instanceof Error
            ? caught.message
            : 'Could not submit the swap.'
        );
    } finally {
      locked.current = false;
      if (active.current) setBusy(false);
    }
  };
  let amounts: ReturnType<typeof validateQuote> | undefined;
  if (swapRoute && !loading && !isSwapRouteError) {
    try {
      amounts = validateQuote(request, swapRoute);
    } catch {
      /* Never show a mismatched quote as current. */
    }
  }
  return (
    <section className='mt-4 rounded-[14px] border border-canopy-line bg-canopy-bg2 p-4'>
      <h2 className='font-semibold text-lg'>Swap quote</h2>
      {loading && <p role='status'>Fetching route…</p>}
      {isSwapRouteError && (
        <p role='alert'>{swapRouteError || 'Could not fetch a swap route.'}</p>
      )}
      {!loading && !amounts && !isSwapRouteError && (
        <p>Waiting for a matching quote.</p>
      )}
      {amounts && (
        <dl className='mt-3 space-y-2 text-sm'>
          <div>
            <dt>Input</dt>
            <dd>
              {displayAmount(amounts.input, request.inputDecimals)}{' '}
              {request.input}
            </dd>
          </div>
          <div>
            <dt>Estimated output</dt>
            <dd>
              {displayAmount(amounts.output, request.outputDecimals)}{' '}
              {request.output}
            </dd>
          </div>
          <div>
            <dt>Minimum received</dt>
            <dd>
              {displayAmount(amounts.minimum, request.outputDecimals)}{' '}
              {request.output}
            </dd>
          </div>
          <div>
            <dt>Slippage tolerance</dt>
            <dd>{request.tolerance}%</dd>
          </div>
          {swapRoute?.smartSwap?.source && (
            <div>
              <dt>Route source</dt>
              <dd>{swapRoute.smartSwap.source}</dd>
            </div>
          )}
          {swapRoute?.smartSwap?.feeAmount && (
            <div>
              <dt>Platform fee</dt>
              <dd>
                {displayAmount(
                  swapRoute.smartSwap.feeAmount,
                  swapRoute.smartSwap.feeToken.decimals
                )}{' '}
                {swapRoute.smartSwap.feeToken.identifier}
              </dd>
            </div>
          )}
          {swapRoute?.tokenRoute?.length ? (
            <div>
              <dt>Route</dt>
              <dd>{swapRoute.tokenRoute.join(' → ')}</dd>
            </div>
          ) : null}
        </dl>
      )}
      {error && (
        <p role='alert' className='mt-3 text-danger-400'>
          {error}
        </p>
      )}
      {!review && (
        <button
          type='button'
          className={button + ' mt-4'}
          disabled={
            !amounts || busy || loading || !swapRoute?.transactions?.length
          }
          onClick={() => void prepare()}
        >
          Review swap transactions
        </button>
      )}
      {review && (
        <div className='mt-4 space-y-3 border-t border-canopy-line pt-4'>
          <p>
            Network fees: {displayAmount(review.fees, props.decimals)}{' '}
            {props.currency}
          </p>
          {review.transactions.map((transaction, index) => (
            <div
              key={index}
              className='rounded-lg border border-canopy-line p-2 text-sm break-all'
            >
              <h3>Transaction {index + 1}</h3>
              <p>Receiver: {transaction.receiver.toBech32()}</p>
              <p>
                Value:{' '}
                {displayAmount(transaction.value.toString(), props.decimals)}{' '}
                {props.currency}
              </p>
              <p>Gas limit: {transaction.gasLimit.toString()}</p>
              <p>Data: {Buffer.from(transaction.data).toString('utf8')}</p>
            </div>
          ))}
          <button
            type='button'
            className={button}
            disabled={busy || submitted || transactionStatus === 'pending'}
            onClick={() => void confirm()}
          >
            Confirm and sign swap
          </button>
          {submitted && (
            <p role='status'>Swap submitted · {transactionStatus}</p>
          )}
        </div>
      )}
      <button
        type='button'
        className={secondary + ' mt-3 ml-2'}
        disabled={busy || transactionStatus === 'pending'}
        onClick={onCancel}
      >
        Discard quote
      </button>
    </section>
  );
};
export const NativeSwapForm = (props: FormProps) => {
  const {
    tokens,
    wrappedEgld,
    swapConfig,
    isTokensError,
    isTokensLoading,
    getTokens
  } = useFilteredTokens({ enableProgressiveFetching: false });
  const maintenance = useFetchMaintenanceFlag({ isPollingEnabled: false });
  const [input, setInput] = useState(NATIVE_SWAP_TOKEN);
  const [output, setOutput] = useState('');
  const [amount, setAmount] = useState('');
  const [fixed, setFixed] = useState<'input' | 'output'>('input');
  const [tolerance, setTolerance] = useState('1');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [request, setRequest] = useState<ReviewRequest>();
  const sequence = useRef(0);
  const changedTolerance = useRef(false);
  useEffect(() => {
    if (swapConfig && !changedTolerance.current)
      setTolerance(String(swapConfig.defaultSlippage));
  }, [swapConfig?.defaultSlippage]);
  const native: UserEsdtType = {
    identifier: NATIVE_SWAP_TOKEN,
    name: props.currency,
    ticker: props.currency,
    owner: props.address,
    decimals: props.decimals,
    balance: props.balance,
    valueUSD: '0'
  };
  const available = [
    native,
    ...tokens.filter((token) => token.identifier !== NATIVE_SWAP_TOKEN)
  ];
  useEffect(() => {
    getTokens();
  }, []);
  const change = () => {
    setRequest(undefined);
    setError('');
  };
  const quote = () => {
    change();
    try {
      const source = available.find((token) => token.identifier === input);
      const destination = available.find(
        (token) => token.identifier === output
      );
      if (!source || !destination || input === output)
        throw new Error('Choose two different available swap tokens.');
      const percent = Number(tolerance);
      if (
        !tolerance.trim() ||
        !Number.isFinite(percent) ||
        percent < 0 ||
        percent > 100
      )
        throw new Error('Enter a valid slippage tolerance.');
      if (
        swapConfig &&
        (percent < swapConfig.minSlippage || percent > swapConfig.maxSlippage)
      )
        throw new Error('Slippage tolerance is outside the service limits.');
      if (
        swapConfig?.minSwapAmount &&
        Number(amount) < swapConfig.minSwapAmount
      )
        throw new Error('Amount is below the swap service minimum.');
      const requested = atomicAmount(
        amount,
        fixed === 'input' ? source.decimals : destination.decimals
      );
      if (
        fixed === 'input' &&
        (!source.balance ||
          !/^\d+$/.test(source.balance) ||
          BigInt(source.balance) < BigInt(requested))
      )
        throw new Error('Insufficient input token balance.');
      setRequest({
        id: ++sequence.current,
        input,
        output,
        amount: requested,
        fixed,
        tolerance: percent,
        inputDecimals: source.decimals,
        outputDecimals: destination.decimals
      });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Could not request a quote.'
      );
    }
  };
  return (
    <div className='space-y-4 rounded-[14px] border border-canopy-line bg-canopy-bg2 p-5 font-canopySans text-canopy-off'>
      <h2 className='text-lg font-semibold'>Swap assets</h2>
      {maintenance && (
        <p role='alert'>Swaps are temporarily unavailable for maintenance.</p>
      )}
      {isTokensError && (
        <p role='alert'>
          Could not load swap tokens.{' '}
          <button type='button' onClick={() => getTokens()}>
            Retry
          </button>
        </p>
      )}
      <div className='flex gap-2'>
        <input
          aria-label='Search swap tokens'
          className={field}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder='Search tokens'
        />
        <button
          className={secondary}
          type='button'
          disabled={isTokensLoading}
          onClick={() => getTokens({ searchInput: search })}
        >
          Search
        </button>
      </div>
      <label className='block'>
        From
        <select
          aria-label='From token'
          className={field}
          value={input}
          onChange={(event) => {
            change();
            setInput(event.target.value);
          }}
        >
          {available.map((token) => (
            <option key={token.identifier} value={token.identifier}>
              {token.ticker || token.identifier} · {token.identifier}
            </option>
          ))}
        </select>
      </label>
      <button
        type='button'
        className={secondary}
        onClick={() => {
          change();
          setInput(output);
          setOutput(input);
          setAmount('');
        }}
        disabled={!output}
      >
        Switch tokens
      </button>
      <label className='block'>
        To
        <select
          aria-label='To token'
          className={field}
          value={output}
          onChange={(event) => {
            change();
            setOutput(event.target.value);
          }}
        >
          <option value=''>Select a token</option>
          {available.map((token) => (
            <option key={token.identifier} value={token.identifier}>
              {token.ticker || token.identifier} · {token.identifier}
            </option>
          ))}
        </select>
      </label>
      <label className='block'>
        Quote type
        <select
          className={field}
          value={fixed}
          onChange={(event) => {
            change();
            setFixed(event.target.value === 'output' ? 'output' : 'input');
          }}
        >
          <option value='input'>Exact input</option>
          <option value='output'>Exact output</option>
        </select>
      </label>
      <label className='block'>
        Amount
        <input
          className={field}
          inputMode='decimal'
          value={amount}
          onChange={(event) => {
            change();
            setAmount(event.target.value);
          }}
        />
      </label>
      <label className='block'>
        Slippage tolerance (%)
        <input
          className={field}
          inputMode='decimal'
          list='swap-slippage'
          value={tolerance}
          onChange={(event) => {
            change();
            changedTolerance.current = true;
            setTolerance(event.target.value);
          }}
        />
      </label>
      <datalist id='swap-slippage'>
        {swapConfig?.slippageValues.map((value) => (
          <option key={value} value={value} />
        ))}
      </datalist>
      {error && (
        <p role='alert' className='text-danger-400'>
          {error}
        </p>
      )}
      <button
        className={button}
        type='button'
        disabled={maintenance || isTokensLoading || !output || !amount}
        onClick={quote}
      >
        Get swap quote
      </button>
      {request && (
        <QuoteReview
          key={request.id}
          request={request}
          wrappedEgld={wrappedEgld}
          {...props}
          onCancel={() => setRequest(undefined)}
        />
      )}
    </div>
  );
};
