import { DragEvent, useState } from 'react';
import { faUpload, faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import BigNumber from 'bignumber.js';
import classNames from 'classnames';
import { TransactionProcessingScreen } from 'components/TransactionProcessingScreen';
import { useSendTransactions } from 'hooks';
import { Address, TransactionsFactoryConfig } from 'lib/sdkCore';
import { ValidatorsTransactionsFactory } from 'lib/sdkCoreValidators';
import { formatAmount } from 'lib/sdkDappUtils';
import { parseValidatorKeysFile } from '../helpers/parseValidatorKeysFile';

// Real MultiversX network economics (systemSmartContractsConfig.toml,
// confirmed against our own LDevnet config this session):
// GenesisNodePrice = 2500 xEGLD -- the minimum stake required per validator
// node, enforced by the staking system smart contract itself.
const GENESIS_NODE_PRICE_EGLD = 2500;

type Step = 'form' | 'summary' | 'confirm';

const STEPS: { key: Step; label: string }[] = [
  { key: 'form', label: 'Add Nodes' },
  { key: 'summary', label: 'Transaction Summary' },
  { key: 'confirm', label: 'Confirm Transaction' }
];

interface AddNodesModalProps {
  onClose: () => void;
  address: string;
  chainId: string;
  egldLabel: string;
  numDecimals: number;
  accountBalance: string;
  currentStakeFormatted: string;
}

export const AddNodesModal = ({
  onClose,
  address,
  chainId,
  egldLabel,
  numDecimals,
  accountBalance,
  currentStakeFormatted
}: AddNodesModalProps) => {
  const [step, setStep] = useState<Step>('form');
  const [keysFile, setKeysFile] = useState<File | null>(null);
  const [parsedNodeCount, setParsedNodeCount] = useState(0);
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState('');
  const [isDragActive, setIsDragActive] = useState(false);

  const { sendTransactions, transactionStatus } = useSendTransactions();

  const balance = new BigNumber(
    formatAmount({
      input: accountBalance,
      decimals: numDecimals,
      digits: 4,
      showLastNonZeroDecimal: true
    })
  );

  const factory = new ValidatorsTransactionsFactory({
    config: new TransactionsFactoryConfig({ chainID: chainId })
  });

  const readKeysFile = async (file: File) => {
    setKeysFile(file);
    setFormError('');
    setParsedNodeCount(0);
    try {
      const signers = await parseValidatorKeysFile(file);
      const numNodes = signers.getNumOfNodes();
      setParsedNodeCount(numNodes);
      const minRequired = new BigNumber(GENESIS_NODE_PRICE_EGLD).multipliedBy(
        numNodes
      );
      setAmount((current) =>
        !current || new BigNumber(current || '0').isLessThan(minRequired)
          ? minRequired.toFixed()
          : current
      );
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Could not read this file.'
      );
    }
  };

  const handleFileInputChange = (file: File | null) => {
    if (file) {
      void readKeysFile(file);
    } else {
      setKeysFile(null);
      setParsedNodeCount(0);
    }
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void readKeysFile(file);
    }
  };

  const minRequired = new BigNumber(GENESIS_NODE_PRICE_EGLD).multipliedBy(
    parsedNodeCount
  );
  const amountBN = new BigNumber(amount || '0');

  const goToSummary = () => {
    setFormError('');
    if (!keysFile || parsedNodeCount === 0) {
      setFormError('Select a validator key file first.');
      return;
    }
    if (amountBN.isNaN() || amountBN.isLessThanOrEqualTo(0)) {
      setFormError('Enter a valid amount to stake.');
      return;
    }
    if (amountBN.isLessThan(minRequired)) {
      setFormError(
        `Amount is below the minimum required (${minRequired.toFixed()} ${egldLabel}).`
      );
      return;
    }
    if (amountBN.isGreaterThan(balance)) {
      setFormError('Amount exceeds your current balance.');
      return;
    }
    setStep('summary');
  };

  const handleConfirm = async () => {
    if (!keysFile) {
      return;
    }
    setStep('confirm');
    try {
      const signers = await parseValidatorKeysFile(keysFile);
      const amountWei =
        BigInt(amountBN.toFixed(0)) * 10n ** BigInt(numDecimals);
      const transaction = await factory.createTransactionForStaking(
        new Address(address),
        {
          validatorsFile: signers,
          amount: amountWei
        }
      );
      await sendTransactions([transaction]);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Could not build this transaction.'
      );
      setStep('summary');
    }
  };

  const currentStepIndex = STEPS.findIndex((entry) => entry.key === step);

  return (
    <div
      role='dialog'
      aria-modal='true'
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4'
    >
      <div
        className='relative mx-auto flex w-full max-w-[530px] flex-col gap-4 overflow-y-auto rounded-3xl bg-neutral-900 p-8'
        style={{ maxHeight: '90vh' }}
      >
        <button
          type='button'
          aria-label='Close'
          onClick={onClose}
          className='absolute right-6 top-6 text-neutral-500 hover:text-neutral-300'
        >
          <FontAwesomeIcon icon={faXmark} className='h-4 w-4' />
        </button>

        <div className='flex items-center justify-center gap-6'>
          {STEPS.map((entry, index) => (
            <div key={entry.key} className='flex items-center gap-2'>
              {index > 0 && <span className='h-px w-8 bg-neutral-700' />}
              <div className='flex flex-col items-center gap-1'>
                <span
                  className={classNames(
                    'flex h-6 w-6 items-center justify-center rounded-full text-xs',
                    index <= currentStepIndex
                      ? 'bg-brand text-neutral-900'
                      : 'bg-neutral-800 text-neutral-500'
                  )}
                >
                  {index + 1}
                </span>
                <span
                  className={classNames(
                    'text-xs',
                    index === currentStepIndex
                      ? 'text-neutral-200'
                      : 'text-neutral-500'
                  )}
                >
                  {entry.label}
                </span>
              </div>
            </div>
          ))}
        </div>

        {step === 'form' && (
          <>
            <div className='text-center'>
              <h2 className='text-lg font-semibold text-neutral-100'>
                Add Nodes
              </h2>
              <p className='mt-1 text-sm text-neutral-500'>
                Current stake:{' '}
                <span className='text-brand'>{currentStakeFormatted}</span>
              </p>
            </div>

            {formError && (
              <div className='rounded-low bg-danger-950 px-4 py-3 text-sm text-danger-300'>
                {formError}
              </div>
            )}

            <div className='flex items-center justify-between text-sm'>
              <label className='text-neutral-400'>Amount to stake</label>
              <span className='text-xs text-neutral-500'>
                Available: {balance.toFixed(4)} {egldLabel}
              </span>
            </div>
            <div className='flex items-center gap-2 rounded-low border border-neutral-700 bg-neutral-950 px-3 py-2'>
              <input
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder='0'
                className='w-full bg-transparent text-sm text-neutral-200 placeholder-neutral-600 focus:outline-none'
              />
              <span className='text-xs text-neutral-500'>{egldLabel}</span>
              <button
                type='button'
                onClick={() => setAmount(balance.toFixed())}
                className='text-xs font-semibold text-brand'
              >
                Max
              </button>
            </div>

            <label
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragActive(true);
              }}
              onDragLeave={() => setIsDragActive(false)}
              onDrop={handleDrop}
              className={classNames(
                'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-medium border-2 border-dashed px-6 py-10 text-center',
                isDragActive
                  ? 'border-brand bg-neutral-950'
                  : 'border-neutral-700 bg-neutral-950'
              )}
            >
              <FontAwesomeIcon
                icon={faUpload}
                className='h-6 w-6 text-neutral-500'
              />
              {keysFile ? (
                <p className='text-sm text-neutral-300'>
                  {keysFile.name} — {parsedNodeCount} node(s) found
                </p>
              ) : (
                <p className='text-sm text-neutral-500'>
                  Drag and drop here or{' '}
                  <span className='text-brand'>Select a file</span>
                </p>
              )}
              <input
                type='file'
                accept='.pem'
                className='hidden'
                onChange={(event) =>
                  handleFileInputChange(event.target.files?.[0] ?? null)
                }
              />
            </label>

            <button
              type='button'
              onClick={goToSummary}
              className='w-full rounded-low bg-brand px-4 py-2 text-sm font-semibold text-neutral-900'
            >
              Add Nodes
            </button>
            <button
              type='button'
              onClick={onClose}
              className='w-full py-1 text-center text-sm text-neutral-400'
            >
              Close
            </button>
          </>
        )}

        {step === 'summary' && (
          <>
            <h2 className='text-center text-lg font-semibold text-neutral-100'>
              Transaction Summary
            </h2>

            {formError && (
              <div className='rounded-low bg-danger-950 px-4 py-3 text-sm text-danger-300'>
                {formError}
              </div>
            )}

            <div className='flex flex-col gap-1 border-t border-neutral-800 pt-3'>
              <p className='text-xs text-neutral-500'>Validator keys file</p>
              <p className='text-sm text-neutral-100'>{keysFile?.name}</p>
            </div>
            <div className='flex flex-col gap-1 border-t border-neutral-800 pt-3'>
              <p className='text-xs text-neutral-500'>Number of nodes</p>
              <p className='text-sm text-neutral-100'>{parsedNodeCount}</p>
            </div>
            <div className='flex flex-col gap-1 border-t border-neutral-800 pt-3'>
              <p className='text-xs text-neutral-500'>Amount to stake</p>
              <p className='text-sm text-neutral-100'>
                {amountBN.toFixed()} {egldLabel}
              </p>
            </div>
            <button
              type='button'
              onClick={handleConfirm}
              className='w-full rounded-low bg-brand px-4 py-2 text-sm font-semibold text-neutral-900'
            >
              Confirm
            </button>
            <button
              type='button'
              onClick={() => setStep('form')}
              className='w-full py-1 text-center text-sm text-neutral-400'
            >
              Back
            </button>
          </>
        )}

        {step === 'confirm' && (
          <>
            <h2 className='text-center text-lg font-semibold text-neutral-100'>
              Confirm Transaction
            </h2>
            <TransactionProcessingScreen
              status={transactionStatus}
              successMessage={`${parsedNodeCount} node(s) staked successfully.`}
              onDone={onClose}
              onTryAgain={() => setStep('summary')}
            />
          </>
        )}
      </div>
    </div>
  );
};
