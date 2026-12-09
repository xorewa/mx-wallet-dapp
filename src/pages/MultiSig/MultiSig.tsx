import { FormEvent, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useSignMessage } from 'components/NetworkSwitcher/hooks/useSignMessage';
import { useSendTransactions } from 'hooks';
import { Address, AddressComputer } from 'lib/sdkCore';
import {
  refreshNativeAuthTokenLogin,
  useGetAccount,
  useGetNetworkConfig,
  useGetTransactionSessions
} from 'lib/sdkDapp';
import { networkSelector } from 'redux/selectors';
import { AuthRedirectWrapper } from 'wrappers';
import { Board, getContractAddress, readBoard } from './board';
import {
  createDeploymentTransaction,
  DEPLOYMENT_GAS_LIMIT
} from './deployment';
import { MultiSigAssetForm } from './MultiSigAssetForm';
import {
  availableActions,
  availableBatchActions,
  readGroup,
  canPropose,
  Operation,
  prepareOperation,
  ProposalKind,
  serializeReview,
  validateOperation
} from './operations';
import { BoardRecord, listBoards, removeBoard, saveBoard } from './registry';

const cardClass = 'rounded-[14px] border border-canopy-line bg-canopy-bg2 p-5';
const buttonClass =
  'rounded-[8px] bg-brand px-4 py-2 text-sm font-semibold text-neutral-900 disabled:opacity-50';

interface BoardSessionProps {
  apiAddress: string;
  chainId: string;
  userAddress: string;
  hrp: string;
  currency: string;
  toolsApi?: string;
  getToolsToken?: () => Promise<string | null>;
}

export const BoardSession = ({
  apiAddress,
  chainId,
  userAddress,
  hrp,
  currency,
  toolsApi,
  getToolsToken
}: BoardSessionProps) => {
  const [input, setInput] = useState('');
  const [board, setBoard] = useState<Board>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [kind, setKind] = useState<ProposalKind>('addMember');
  const [target, setTarget] = useState('');
  const [value, setValue] = useState('');
  const [review, setReview] = useState<Operation | { kind: 'deploy' }>();
  const [savedBoards, setSavedBoards] = useState<BoardRecord[]>([]);
  const [registryBusy, setRegistryBusy] = useState(false);
  const [deploymentSession, setDeploymentSession] = useState<string | null>(
    null
  );
  const sessions = useGetTransactionSessions();
  const [submitting, setSubmitting] = useState(false);
  const lock = useRef(false);
  const active = useRef(true);
  const { sendTransactions, transactionStatus, resetTransactionStatus } =
    useSendTransactions();
  const busy =
    loading || submitting || registryBusy || transactionStatus === 'pending';

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  useEffect(() => {
    if (deploymentSession && transactionStatus === 'success') {
      const tx = sessions[deploymentSession]?.transactions[0];
      if (
        tx &&
        tx.sender === userAddress &&
        tx.receiver === Address.Zero().toBech32()
      ) {
        const deployed = new AddressComputer().computeContractAddress(
          new Address(tx.sender),
          BigInt(tx.nonce)
        );
        setInput(deployed.toBech32());
      } else {
        setError(
          'Deployment confirmed. Obtain the exact contract address from the transaction details and connect it.'
        );
      }
      setDeploymentSession(null);
    }
  }, [deploymentSession, transactionStatus, sessions, userAddress]);

  const withRegistry = async (
    operation: (url: string, token: string) => Promise<void>
  ) => {
    if (!toolsApi || !getToolsToken || busy) return;
    setRegistryBusy(true);
    setError('');
    try {
      const token = await getToolsToken();
      if (!active.current) return;
      if (!token) throw new Error('Authentication required.');
      await operation(toolsApi, token);
    } catch {
      if (active.current)
        setError(
          'Could not access saved boards. Check the Tools API and authenticate again.'
        );
    } finally {
      if (active.current) setRegistryBusy(false);
    }
  };

  const refreshBoards = () =>
    withRegistry(async (url, token) => {
      const records = await listBoards(url, token);
      if (active.current)
        setSavedBoards(
          records.filter((record) => record.address === userAddress)
        );
    });

  const startReview = (operation: Operation) => {
    if (!board || busy) return;
    setError('');
    try {
      validateOperation(board, userAddress, hrp, operation);
      setReview(operation);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Invalid operation');
    }
  };

  const confirmReview = async () => {
    if (!review || busy || lock.current || (!board && review.kind !== 'deploy'))
      return;
    lock.current = true;
    setSubmitting(true);
    setError('');
    try {
      const transaction =
        review.kind === 'deploy'
          ? await createDeploymentTransaction(userAddress, chainId)
          : await prepareOperation({
              board: board!,
              operation: review,
              apiAddress,
              chainId,
              userAddress,
              hrp
            });
      if (!active.current) return;
      const sessionId = await sendTransactions([transaction]);
      if (active.current) {
        if (review.kind === 'deploy' && sessionId)
          setDeploymentSession(sessionId);
        setBoard(undefined);
        setReview(undefined);
      }
    } catch (caught) {
      if (active.current) {
        setError(
          caught instanceof Error
            ? caught.message
            : 'Unable to prepare operation'
        );
        setReview(undefined);
        setBoard(undefined);
      }
    } finally {
      lock.current = false;
      if (active.current) setSubmitting(false);
    }
  };

  const load = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || review) return;
    resetTransactionStatus();
    setBoard(undefined);
    setError('');
    setLoading(true);
    try {
      const multisigAddress = getContractAddress(input, hrp);
      setBoard(
        await readBoard({ apiAddress, chainId, multisigAddress, userAddress })
      );
    } catch {
      setError(
        'Unable to load the board. Check the contract address, network and contract compatibility.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='mx-auto flex max-w-4xl flex-col gap-4 p-4'>
      <h1 className='text-2xl font-semibold'>MultiSig</h1>
      <p>
        Connect to an existing MultiSig smart contract on the active network.
        Verify its address and code with your board before signing.
      </p>
      {transactionStatus === 'success' && (
        <p role='status'>
          Transaction confirmed. Reload the board to see its updated state.
        </p>
      )}
      {transactionStatus === 'fail' && (
        <p role='alert'>
          Transaction unsuccessful. Reload the board before trying again.
        </p>
      )}
      <section className={cardClass}>
        <h2 className='text-lg font-semibold'>MultiSig boards</h2>
        <button
          type='button'
          className={buttonClass + ' mt-2'}
          disabled={busy || Boolean(review)}
          onClick={() => {
            setError('');
            setReview({ kind: 'deploy' });
          }}
        >
          Deploy new board
        </button>
        {toolsApi && (
          <button
            type='button'
            className={buttonClass + ' ml-2 mt-2'}
            disabled={busy || Boolean(review)}
            onClick={refreshBoards}
          >
            Load saved boards
          </button>
        )}
        {!toolsApi && (
          <p className='mt-2 text-sm'>
            Configure the Tools API to save and discover boards.
          </p>
        )}
        {savedBoards.map((record) => (
          <div key={record.id} className='mt-3 flex flex-wrap gap-2'>
            <button
              className='break-all underline'
              type='button'
              disabled={busy || Boolean(review)}
              onClick={() => {
                setInput(record.contract);
                setBoard(undefined);
              }}
            >
              {record.contract}
            </button>
            <button
              type='button'
              className='underline'
              disabled={busy || Boolean(review)}
              onClick={() =>
                withRegistry(async (url, token) => {
                  await removeBoard(url, token, record.id);
                  if (active.current)
                    setSavedBoards((current) =>
                      current.filter((row) => row.id !== record.id)
                    );
                })
              }
            >
              Disconnect board
            </button>
          </div>
        ))}
      </section>
      <form className={cardClass} onSubmit={load}>
        <label className='block' htmlFor='multisig-address'>
          MultiSig contract address
        </label>
        <input
          id='multisig-address'
          className='my-3 w-full rounded-lg border border-canopy-line bg-canopy-bg3 p-3'
          value={input}
          required
          disabled={busy || Boolean(review)}
          onChange={(event) => {
            setInput(event.target.value);
            setBoard(undefined);
            setError('');
          }}
        />
        <button
          type='submit'
          className={buttonClass}
          disabled={busy || Boolean(review) || !input.trim()}
        >
          {loading ? 'Loading…' : 'Load board'}
        </button>
        {error && (
          <p role='alert' className='mt-3'>
            {error}
          </p>
        )}
      </form>
      {board && (
        <>
          <section className={cardClass}>
            <h2 className='text-lg font-semibold'>Board overview</h2>
            <p className='break-all'>{board.multisigAddress}</p>
            <p>Quorum: {board.quorum}</p>
            <p>Your role: {board.role}</p>
            {toolsApi && (
              <button
                type='button'
                className={buttonClass + ' mt-2'}
                disabled={busy || Boolean(review)}
                onClick={() =>
                  withRegistry(async (url, token) => {
                    const record = await saveBoard(
                      url,
                      token,
                      board.multisigAddress
                    );
                    if (active.current)
                      setSavedBoards((current) => [
                        ...current.filter((row) => row.id !== record.id),
                        record
                      ]);
                  })
                }
              >
                Save board
              </button>
            )}
            <h3 className='mt-4 font-semibold'>Board members</h3>
            {board.members.length === 0 ? (
              <p>No board members</p>
            ) : (
              <ul>
                {board.members.map((member) => (
                  <li key={member} className='break-all'>
                    {member}
                  </li>
                ))}
              </ul>
            )}
            <h3 className='mt-4 font-semibold'>Proposers</h3>
            {board.proposers.length === 0 ? (
              <p>No proposers</p>
            ) : (
              <ul>
                {board.proposers.map((proposer) => (
                  <li key={proposer} className='break-all'>
                    {proposer}
                  </li>
                ))}
              </ul>
            )}
          </section>
          {canPropose(board, userAddress) && (
            <form
              className={cardClass}
              onSubmit={(event) => {
                event.preventDefault();
                startReview({ kind, target, value });
              }}
            >
              <h2 className='text-lg font-semibold'>New proposal</h2>
              <label htmlFor='proposal-kind' className='block mt-3'>
                Proposal type
              </label>
              <select
                id='proposal-kind'
                className='w-full rounded-lg bg-canopy-bg3 p-3'
                value={kind}
                disabled={busy || Boolean(review)}
                onChange={(event) => {
                  setKind(event.target.value as ProposalKind);
                  setTarget('');
                  setValue('');
                }}
              >
                <option value='addMember'>Add board member</option>
                <option value='addProposer'>Add proposer</option>
                <option value='removeUser'>Remove member or proposer</option>
                <option value='changeQuorum'>Change quorum</option>
                <option value='transfer'>Transfer {currency}</option>
                <option value='deposit'>Deposit {currency}</option>
              </select>
              {kind !== 'changeQuorum' && kind !== 'deposit' && (
                <>
                  <label htmlFor='proposal-target' className='block mt-3'>
                    Target address
                  </label>
                  <input
                    id='proposal-target'
                    className='w-full rounded-lg bg-canopy-bg3 p-3'
                    value={target}
                    required
                    disabled={busy || Boolean(review)}
                    onChange={(event) => setTarget(event.target.value)}
                  />
                </>
              )}
              {(kind === 'transfer' ||
                kind === 'deposit' ||
                kind === 'changeQuorum') && (
                <>
                  <label htmlFor='proposal-value' className='block mt-3'>
                    {kind !== 'changeQuorum'
                      ? `Amount in indivisible ${currency} units (not whole tokens)`
                      : 'New quorum'}
                  </label>
                  <input
                    id='proposal-value'
                    className='w-full rounded-lg bg-canopy-bg3 p-3'
                    inputMode='numeric'
                    value={value}
                    required
                    disabled={busy || Boolean(review)}
                    onChange={(event) => setValue(event.target.value)}
                  />
                </>
              )}
              <button
                type='submit'
                className={buttonClass + ' mt-3'}
                disabled={busy || Boolean(review)}
              >
                {kind === 'deposit' ? 'Review deposit' : 'Review proposal'}
              </button>
            </form>
          )}
          {!canPropose(board, userAddress) && (
            <form
              className={cardClass}
              onSubmit={(event) => {
                event.preventDefault();
                startReview({ kind: 'deposit', target: '', value });
              }}
            >
              <h2 className='text-lg font-semibold'>Deposit to board</h2>
              <label htmlFor='deposit-amount'>
                Amount in indivisible {currency} units
              </label>
              <input
                id='deposit-amount'
                inputMode='numeric'
                className='w-full rounded-lg bg-canopy-bg3 p-3'
                value={value}
                onChange={(event) => setValue(event.target.value)}
                required
                disabled={busy || Boolean(review)}
              />
              <button
                type='submit'
                className={buttonClass + ' mt-3'}
                disabled={busy || Boolean(review)}
              >
                Review deposit
              </button>
            </form>
          )}
          <MultiSigAssetForm
            key={board.multisigAddress}
            apiAddress={apiAddress}
            boardAddress={board.multisigAddress}
            userAddress={userAddress}
            currency={currency}
            canPropose={canPropose(board, userAddress)}
            disabled={busy || Boolean(review)}
            onReview={startReview}
          />
          <section className={cardClass}>
            <h2 className='text-lg font-semibold'>Pending proposals</h2>
            {board.actions.length === 0 ? (
              <p>No pending proposals</p>
            ) : (
              board.actions.map((action) => (
                <article
                  key={action.actionId}
                  className='mt-3 rounded-lg border border-canopy-line p-3'
                >
                  <h3 className='font-semibold'>
                    #{action.actionId}: {action.actionData.type}
                  </h3>
                  <p>Group: {action.groupId}</p>
                  <p>Recorded signatures: {action.signers.length}</p>
                  <p>Recorded signatures may include former members.</p>
                  <ul>
                    {action.signers.map((signer) => (
                      <li key={signer.toBech32()} className='break-all'>
                        {signer.toBech32()}
                      </li>
                    ))}
                  </ul>
                  <pre className='mt-2 whitespace-pre-wrap break-all text-xs'>
                    {serializeReview(action.actionData)}
                  </pre>
                  <div className='mt-3 flex flex-wrap gap-2'>
                    {availableActions(board, action, userAddress).map(
                      (actionKind) => (
                        <button
                          key={actionKind}
                          type='button'
                          className={buttonClass}
                          disabled={busy || Boolean(review)}
                          onClick={() =>
                            startReview({
                              kind: actionKind,
                              actionId: action.actionId
                            })
                          }
                        >
                          {
                            {
                              sign: 'Sign proposal',
                              unsign: 'Withdraw signature',
                              perform: 'Perform proposal',
                              signAndPerform: 'Sign & perform proposal',
                              discard: 'Discard proposal'
                            }[actionKind]
                          }
                        </button>
                      )
                    )}
                  </div>
                </article>
              ))
            )}
            {Object.keys(board.groups ?? {}).map((groupKey) => {
              const groupId = Number(groupKey);
              return (
                <div
                  key={groupId}
                  className='mt-3 border-t border-canopy-line pt-3'
                >
                  <h3 className='font-semibold'>Proposal batch #{groupId}</h3>
                  {availableBatchActions(board, groupId, userAddress).map(
                    (actionKind) => (
                      <button
                        className={buttonClass + ' mr-2 mt-2'}
                        key={actionKind}
                        type='button'
                        disabled={busy || Boolean(review)}
                        onClick={() =>
                          startReview({ kind: actionKind, groupId })
                        }
                      >
                        {
                          {
                            signBatch: 'Sign batch',
                            unsignBatch: 'Withdraw batch signatures',
                            performBatch: 'Perform batch',
                            signBatchAndPerform: 'Sign & perform batch',
                            discardBatch: 'Discard batch'
                          }[actionKind]
                        }
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </section>
        </>
      )}
      {review && (board || review.kind === 'deploy') && (
        <section className={cardClass} aria-label='Review MultiSig operation'>
          <h2 className='text-lg font-semibold'>Review MultiSig operation</h2>
          {review.kind === 'deploy' ? (
            <>
              <p>Deploy the verified upstream MultiSig contract.</p>
              <p>
                Initial board member:{' '}
                <span className='break-all'>{userAddress}</span>
              </p>
              <p>Initial quorum: 1</p>
              <p>Gas limit: {DEPLOYMENT_GAS_LIMIT.toString()}</p>
            </>
          ) : (
            <>
              <p>
                Contract:{' '}
                <span className='break-all'>{board?.multisigAddress}</span>
              </p>
              <pre className='whitespace-pre-wrap break-all'>
                {serializeReview(review)}
              </pre>
            </>
          )}
          {'groupId' in review && board && (
            <pre className='whitespace-pre-wrap break-all'>
              {serializeReview(readGroup(board, review.groupId))}
            </pre>
          )}
          {'actionId' in review && (
            <pre className='whitespace-pre-wrap break-all'>
              {serializeReview(
                board?.actions.find(
                  (action) => action.actionId === review.actionId
                )?.actionData
              )}
            </pre>
          )}
          <p>
            Confirm only if you recognize this contract and agree to the
            complete operation.
          </p>
          <div className='flex gap-3 mt-3'>
            <button
              className={buttonClass}
              type='button'
              disabled={busy}
              onClick={confirmReview}
            >
              Confirm and sign
            </button>
            <button
              className='rounded-lg border border-canopy-line p-2'
              type='button'
              disabled={busy}
              onClick={() => setReview(undefined)}
            >
              Cancel
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

export const MultiSig = () => {
  const { address } = useGetAccount();
  const {
    network: { chainId, egldLabel }
  } = useGetNetworkConfig();
  const { activeNetwork } = useSelector(networkSelector);
  const signMessage = useSignMessage();
  const getToolsToken = () =>
    refreshNativeAuthTokenLogin({
      signMessageCallback: signMessage,
      nativeAuthClientConfig: {
        apiAddress: activeNetwork.apiAddress,
        origin: window.location.origin
      }
    });

  return (
    <AuthRedirectWrapper>
      <BoardSession
        key={JSON.stringify([
          activeNetwork.apiAddress,
          chainId,
          address,
          activeNetwork.hrp,
          activeNetwork.toolsApi
        ])}
        apiAddress={activeNetwork.apiAddress}
        chainId={chainId}
        userAddress={address}
        hrp={activeNetwork.hrp ?? 'erd'}
        currency={egldLabel}
        toolsApi={activeNetwork.toolsApi}
        getToolsToken={getToolsToken}
      />
    </AuthRedirectWrapper>
  );
};
