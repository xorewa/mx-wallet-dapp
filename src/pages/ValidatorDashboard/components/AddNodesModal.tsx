import { useState } from 'react';
import BigNumber from 'bignumber.js';
import classNames from 'classnames';
import { FileDropzone } from 'components/FileDropzone';
import {
  FeaturePageLayout,
  featurePageLayoutActionRowClassName,
  featurePageLayoutCancelClassName,
  featurePageLayoutCommitClassName
} from 'components/Layout/FeaturePageLayout';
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

// Section J / "was 33": collapsed from 3 steps to 2 -- the old third step
// existed only to show a spinner while the transaction sent, spending a
// third of the modal's step rail on a screen with no real content of its
// own. That state now renders inside the summary step instead of being a
// separately-numbered step.
type Step = 'form' | 'summary';

const fieldLabelClassName =
  'font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim';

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
  // Section S: file-parse errors attach to the dropzone itself, not the
  // form-level banner used for amount/balance problems.
  const [fileError, setFileError] = useState('');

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
    setFileError('');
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
      setFileError(
        error instanceof Error ? error.message : 'Could not read this file.'
      );
    }
  };

  const handleFileSelect = (file: File | null) => {
    if (file) {
      void readKeysFile(file);
    } else {
      setKeysFile(null);
      setParsedNodeCount(0);
      setFileError('');
    }
  };

  const minRequired = new BigNumber(GENESIS_NODE_PRICE_EGLD).multipliedBy(
    parsedNodeCount
  );
  const amountBN = new BigNumber(amount || '0');
  const amountHasError =
    Boolean(keysFile) &&
    parsedNodeCount > 0 &&
    amountBN.isLessThan(minRequired);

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
      // Section S: the error explains the arithmetic (nodes needed x
      // price vs. actual balance), not just "below the minimum".
      setFormError(
        `${parsedNodeCount} node(s) need ${minRequired.toFixed()} ${egldLabel} — and your balance is ${balance.toFixed()}.`
      );
      return;
    }
    if (amountBN.isGreaterThan(balance)) {
      setFormError(
        `${parsedNodeCount} node(s) need ${minRequired.toFixed()} ${egldLabel} — and your balance is ${balance.toFixed()}.`
      );
      return;
    }
    setStep('summary');
  };

  const handleConfirm = async () => {
    if (!keysFile) {
      return;
    }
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
    }
  };

  if (transactionStatus !== 'idle') {
    return (
      <FeaturePageLayout title='Add nodes'>
        <TransactionProcessingScreen
          status={transactionStatus}
          successMessage={`${parsedNodeCount} node(s) staked successfully.`}
          onDone={onClose}
          onTryAgain={() => setStep('summary')}
        />
      </FeaturePageLayout>
    );
  }

  return (
    <FeaturePageLayout
      title='Add nodes'
      stepLabel={
        step === 'form' ? 'Step 1 of 2 · Keys & stake' : 'Step 2 of 2 · Summary'
      }
      progress={step === 'form' ? 0.5 : 1}
    >
      {step === 'form' && (
        <div className='flex flex-col gap-[18px]'>
          <FileDropzone
            accept='.pem'
            inputId='add-nodes-keys-file'
            dataTestId='addNodesKeysFile'
            helperText='Drag & drop your validator keys file here'
            fileName={keysFile?.name || ''}
            fileMeta={
              parsedNodeCount > 0
                ? `${parsedNodeCount} node(s) found · minimum ${minRequired.toFixed()} ${egldLabel}`
                : undefined
            }
            error={fileError}
            onFileSelect={handleFileSelect}
            onRemove={() => handleFileSelect(null)}
          />

          <div>
            <div className='mb-[7px] flex items-baseline justify-between'>
              <label className={fieldLabelClassName}>Stake</label>
              <span className='text-[13px] text-canopy-offDim'>
                Balance{' '}
                <span className='text-canopy-off'>{balance.toFixed(4)}</span>
              </span>
            </div>
            <div className='relative'>
              <input
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder='0'
                className={classNames(
                  'w-full rounded-[8px] border bg-neutral-950 py-3 pl-3.5 pr-16 text-lg font-medium text-canopy-off',
                  amountHasError ? 'border-danger-600' : 'border-neutral-700'
                )}
              />
              <button
                type='button'
                onClick={() => setAmount(balance.toFixed())}
                className='absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full border border-canopy-lineStrong px-2.5 py-[3px] font-canopyMono text-[11px] font-medium uppercase text-brand hover:bg-canopy-bg3'
              >
                Max
              </button>
            </div>
            {amountHasError && (
              <div className='mt-1.5 flex items-center gap-[7px] text-[13px] text-danger-400'>
                {parsedNodeCount} node(s) need {minRequired.toFixed()}{' '}
                {egldLabel} — and your balance is {balance.toFixed(4)}.
              </div>
            )}
          </div>

          {formError && !amountHasError && (
            <div className='rounded-[8px] border border-danger-600 bg-danger-950 px-4 py-3 text-sm text-danger-300'>
              {formError}
            </div>
          )}

          <div className={featurePageLayoutActionRowClassName}>
            <button
              type='button'
              onClick={onClose}
              className={featurePageLayoutCancelClassName}
            >
              Cancel
            </button>
            <button
              type='button'
              onClick={goToSummary}
              disabled={!keysFile || parsedNodeCount === 0 || amountHasError}
              className={featurePageLayoutCommitClassName}
            >
              Review
            </button>
          </div>
        </div>
      )}

      {step === 'summary' && (
        <div className='flex flex-col gap-[18px]'>
          <div className='rounded-[8px] border border-canopy-line bg-canopy-bg3 p-3.5'>
            <p className={fieldLabelClassName}>Current stake</p>
            <p className='mt-1 text-sm text-canopy-off'>
              {currentStakeFormatted}
            </p>
          </div>

          {formError && (
            <div className='rounded-[8px] border border-danger-600 bg-danger-950 px-4 py-3 text-sm text-danger-300'>
              {formError}
            </div>
          )}

          <div className='flex flex-col gap-3'>
            <div>
              <p className={fieldLabelClassName}>Validator keys file</p>
              <p className='mt-1 text-sm text-canopy-off'>{keysFile?.name}</p>
            </div>
            <div className='border-t border-canopy-line pt-3'>
              <p className={fieldLabelClassName}>Number of nodes</p>
              <p className='mt-1 text-sm text-canopy-off'>{parsedNodeCount}</p>
            </div>
            <div className='border-t border-canopy-line pt-3'>
              <p className={fieldLabelClassName}>Amount to stake</p>
              <p className='mt-1 text-sm text-canopy-off'>
                {amountBN.toFixed()} {egldLabel}
              </p>
            </div>
          </div>

          <div className={featurePageLayoutActionRowClassName}>
            <button
              type='button'
              onClick={() => setStep('form')}
              className={featurePageLayoutCancelClassName}
            >
              Back
            </button>
            <button
              type='button'
              onClick={handleConfirm}
              className={featurePageLayoutCommitClassName}
            >
              Confirm
            </button>
          </div>
        </div>
      )}
    </FeaturePageLayout>
  );
};
