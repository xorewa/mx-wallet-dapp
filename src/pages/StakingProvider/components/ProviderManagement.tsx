import { useEffect, useRef, useState } from 'react';
import { useSendTransactions } from 'hooks';
import { Address, ApiNetworkProvider } from 'lib/sdkCore';
import { formatAmount } from 'lib/sdkDappUtils';
import { parseValidatorKeysFile } from 'pages/ValidatorDashboard/helpers/parseValidatorKeysFile';
import {
  StakingProviderType,
  useGetValidatorKeysQuery,
  useGetOwnedProvidersQuery
} from 'redux/endpoints';
import {
  prepareProviderOperation,
  providerNodeActions,
  ProviderOperation,
  ProviderNodeAction
} from '../helpers/providerActions';

const button =
  'rounded-lg border border-canopy-line px-3 py-2 text-sm disabled:opacity-50 hover:border-brand';
const field = 'rounded-lg border border-canopy-line bg-canopy-bg3 p-2 w-full';
type Props = {
  address: string;
  apiAddress: string;
  chainId: string;
  decimals: number;
  currency: string;
  provider: StakingProviderType;
};
const labels: Record<ProviderNodeAction, string> = {
  stake: 'Stake',
  unstake: 'Unstake',
  restake: 'Restake',
  unbond: 'Unbond',
  unjail: 'Unjail',
  remove: 'Remove'
};

export const ProviderManagement = ({
  address,
  apiAddress,
  chainId,
  decimals,
  currency,
  provider
}: Props) => {
  const providers = useGetOwnedProvidersQuery({ address, apiAddress });
  const nodes = useGetValidatorKeysQuery({
    address: provider.provider,
    apiAddress
  });
  const { refetch: refreshProviders } = providers;
  const { refetch: refreshNodes } = nodes;
  const { sendTransactions, transactionStatus, resetTransactionStatus } =
    useSendTransactions();
  const [review, setReview] = useState<ProviderOperation>();
  const [selected, setSelected] = useState<string[]>([]);
  const [fee, setFee] = useState('');
  const [cap, setCap] = useState('');
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const active = useRef(true);
  const lock = useRef(false);
  const busy = working || transactionStatus === 'pending';
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    if (transactionStatus === 'success') {
      void refreshProviders();
      void refreshNodes();
    }
  }, [transactionStatus, refreshProviders, refreshNodes]);
  const start = (operation: ProviderOperation) => {
    if (busy || review || lock.current) return;
    resetTransactionStatus();
    setError('');
    setReview(operation);
  };
  const add = async (file: File) => {
    if (busy || review || lock.current) return;
    lock.current = true;
    setWorking(true);
    setError('');
    try {
      const signers = await parseValidatorKeysFile(file);
      const contract = Address.newFromBech32(provider.provider);
      const proofs = signers.getSigners().map((signer) => ({
        key: signer.getPubkey().hex(),
        signature: signer.sign(contract.getPublicKey())
      }));
      if (!active.current) return;
      resetTransactionStatus();
      setReview({ action: 'add', proofs });
    } catch {
      if (active.current)
        setError(
          'Unable to read validator PEM file. Select a valid validator key file.'
        );
    } finally {
      lock.current = false;
      if (active.current) setWorking(false);
    }
  };
  const confirm = async () => {
    if (busy || !review || lock.current) return;
    lock.current = true;
    setWorking(true);
    setError('');
    try {
      const [freshProviders, freshNodes, account] = await Promise.all([
        refreshProviders().unwrap(),
        refreshNodes().unwrap(),
        new ApiNetworkProvider(apiAddress).getAccount(
          Address.newFromBech32(address)
        )
      ]);
      const matches = freshProviders.filter(
        (item) => item.owner === address && item.provider === provider.provider
      );
      if (matches.length !== 1)
        throw new Error(
          'Provider ownership changed. Refresh before continuing.'
        );
      const tx = await prepareProviderOperation({
        owner: address,
        chainId,
        provider: matches[0],
        nodes: freshNodes,
        operation: review,
        decimals,
        balance: account.balance.toString()
      });
      if (!active.current) return;
      const session = await sendTransactions([tx]);
      if (active.current && session) {
        setReview(undefined);
        setSelected([]);
      }
    } catch (caught) {
      if (active.current)
        setError(
          caught instanceof Error
            ? caught.message
            : 'Unable to prepare provider operation.'
        );
    } finally {
      lock.current = false;
      if (active.current) setWorking(false);
    }
  };
  const display = (amount: string) =>
    formatAmount({
      input: amount,
      decimals,
      digits: decimals,
      showLastNonZeroDecimal: true
    }) +
    ' ' +
    currency;
  const data = nodes.currentData ?? [];
  const disabled =
    busy || Boolean(review) || nodes.isError || providers.isError;
  return (
    <div className='flex flex-col gap-4'>
      <section className='rounded-[14px] border border-canopy-line bg-canopy-bg2 p-4'>
        <h2 className='font-semibold'>Your staking provider</h2>
        <p className='break-all font-canopyMono text-xs mt-2'>
          {provider.provider}
        </p>
        <p className='mt-2'>Locked stake: {display(provider.locked)}</p>
        <p>
          Delegation cap:{' '}
          {provider.delegationCap === '0'
            ? 'Uncapped'
            : display(provider.delegationCap)}
        </p>
        <p>Service fee: {provider.serviceFee * 100}%</p>
        <button
          className={button + ' mt-3'}
          disabled={busy}
          type='button'
          onClick={() => {
            void refreshProviders();
            void refreshNodes();
          }}
        >
          Refresh provider
        </button>
        {(nodes.isError || providers.isError) && (
          <p role='alert'>
            Could not load provider data. Refresh before making changes.
          </p>
        )}
      </section>
      <section className='rounded-[14px] border border-canopy-line bg-canopy-bg2 p-4 flex flex-col gap-2'>
        <h2 className='font-semibold'>Provider settings</h2>
        <label htmlFor='provider-fee'>New service fee (%)</label>
        <input
          id='provider-fee'
          className={field}
          value={fee}
          onChange={(event) => setFee(event.target.value)}
          disabled={disabled}
        />
        <button
          className={button}
          disabled={disabled || !fee}
          type='button'
          onClick={() => start({ action: 'fee', input: fee })}
        >
          Review service fee
        </button>
        <label htmlFor='provider-cap'>
          Delegation cap ({currency}, 0 = uncapped)
        </label>
        <input
          id='provider-cap'
          className={field}
          value={cap}
          onChange={(event) => setCap(event.target.value)}
          disabled={disabled}
        />
        <button
          className={button}
          disabled={disabled || !cap}
          type='button'
          onClick={() => start({ action: 'cap', input: cap })}
        >
          Review delegation cap
        </button>
        {typeof provider.checkCapOnRedelegate === 'boolean' && (
          <button
            className={button}
            disabled={disabled}
            type='button'
            onClick={() =>
              start({
                action: 'capCheck',
                enabled: !provider.checkCapOnRedelegate
              })
            }
          >
            {provider.checkCapOnRedelegate ? 'Disable' : 'Enable'} cap check on
            redelegation
          </button>
        )}
        <label htmlFor='provider-name'>Provider name</label>
        <input
          id='provider-name'
          className={field}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={disabled}
        />
        <label htmlFor='provider-website'>Website</label>
        <input
          id='provider-website'
          className={field}
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
          disabled={disabled}
        />
        <label htmlFor='provider-identity'>Identity</label>
        <input
          id='provider-identity'
          className={field}
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          disabled={disabled}
        />
        <button
          type='button'
          className={button}
          disabled={disabled || !name.trim()}
          onClick={() =>
            start({ action: 'metadata', name, website, identifier })
          }
        >
          Review metadata
        </button>
      </section>
      <section className='rounded-[14px] border border-canopy-line bg-canopy-bg2 p-4'>
        <h2 className='font-semibold'>Manage nodes</h2>
        <label className='block mt-3' htmlFor='provider-keys'>
          Add validator keys (PEM)
        </label>
        <input
          id='provider-keys'
          className='block text-sm'
          type='file'
          accept='.pem'
          disabled={disabled}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void add(file);
          }}
        />
        {nodes.isLoading && <p>Loading nodes…</p>}
        {nodes.currentData?.length === 0 && (
          <p className='mt-3'>No registered provider nodes.</p>
        )}
        {data.map((node) => (
          <article
            className='mt-3 border-t border-canopy-line pt-3'
            key={node.blsKey}
          >
            <label className='flex items-start gap-2'>
              <input
                type='checkbox'
                disabled={disabled}
                checked={selected.includes(node.blsKey)}
                onChange={(event) =>
                  setSelected((previous) =>
                    event.target.checked
                      ? [...previous, node.blsKey]
                      : previous.filter((key) => key !== node.blsKey)
                  )
                }
              />
              <span className='break-all font-canopyMono text-xs'>
                {node.blsKey}
              </span>
            </label>
            <p>Status: {node.status}</p>
            {node.status === 'unStaked' &&
              Number(node.remainingUnBondPeriod) > 0 && (
                <p>Unbond cooldown: {node.remainingUnBondPeriod} rounds</p>
              )}
            <div className='mt-2 flex gap-2 flex-wrap'>
              {providerNodeActions(node).map((action) => (
                <button
                  type='button'
                  className={button}
                  key={action}
                  disabled={disabled}
                  onClick={() => start({ action, keys: [node.blsKey] })}
                >
                  {labels[action]}
                </button>
              ))}
            </div>
          </article>
        ))}
        {!!selected.length && (
          <div className='mt-3 flex gap-2 flex-wrap'>
            {(Object.keys(labels) as ProviderNodeAction[]).map((action) => {
              const eligible = data
                .filter(
                  (node) =>
                    selected.includes(node.blsKey) &&
                    providerNodeActions(node).includes(action)
                )
                .map((node) => node.blsKey);
              return (
                <button
                  type='button'
                  className={button}
                  key={action}
                  disabled={disabled || !eligible.length}
                  onClick={() => start({ action, keys: eligible })}
                >
                  {labels[action]} selected ({eligible.length})
                </button>
              );
            })}
          </div>
        )}
      </section>
      {review && (
        <section className='rounded-[14px] border border-canopy-line bg-canopy-bg2 p-4'>
          <h2 className='font-semibold'>Review provider operation</h2>
          <p className='break-all'>Contract: {provider.provider}</p>
          <pre className='whitespace-pre-wrap break-all text-sm my-3'>
            {JSON.stringify(
              review.action === 'add'
                ? {
                    action: 'add',
                    publicKeys: review.proofs.map((proof) => proof.key)
                  }
                : review,
              null,
              2
            )}
          </pre>
          {review.action === 'unjail' && (
            <p>
              Unjail fees:{' '}
              {display(
                (2500000000000000000n * BigInt(review.keys.length)).toString()
              )}
            </p>
          )}
          <div className='flex gap-2'>
            <button
              className='rounded-lg bg-brand px-4 py-2 font-semibold text-neutral-900 disabled:opacity-50'
              type='button'
              disabled={busy}
              onClick={() => void confirm()}
            >
              Confirm and sign
            </button>
            <button
              className={button}
              type='button'
              disabled={busy}
              onClick={() => setReview(undefined)}
            >
              Cancel
            </button>
          </div>
        </section>
      )}
      {error && <p role='alert'>{error}</p>}
      {transactionStatus === 'success' && (
        <p role='status'>Provider operation confirmed.</p>
      )}
      {transactionStatus === 'fail' && (
        <p role='alert'>Provider operation unsuccessful.</p>
      )}
    </div>
  );
};
