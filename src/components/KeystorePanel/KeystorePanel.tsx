import { useCallback, useState, useEffect, ChangeEvent } from 'react';
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { formatFileSize } from 'components/FileDropzone';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import { accessWallet } from '../../providers/Keystore/accessWallet';
import { parseKeystoreJSON } from '../../providers/Keystore/parseKeystoreJSON';
import { AddressScreens } from '../AddressScreens/AddressScreens';
import {
  FileLoginPanel,
  FileLoginFormValues
} from '../FileLoginPanel/FileLoginPanel';

interface IKeystorePanelProps {
  onSubmit: (values: {
    privateKey: string;
    address: string;
    keystoreFile?: string;
    keystoreFileName?: string;
    addressIndex?: number;
  }) => void;
  needsAddress?: boolean;
  savedKeystoreFile?: string;
  keystoreFileName?: string;
  onShowAddressSelectionChange?: (showAddressSelection: boolean) => void;
}

export const KeystorePanel = ({
  onSubmit,
  needsAddress,
  savedKeystoreFile,
  keystoreFileName,
  onShowAddressSelectionChange
}: IKeystorePanelProps) => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [fileMeta, setFileMeta] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  // Split from the single conflated `error` this used to be -- Section S's
  // "errors attach to the file, one position" is specifically about the
  // *file* error (bad/unreadable keystore), which now renders on the
  // FileDropzone itself via FileLoginPanel's `error` prop. A wrong
  // password is a different field's problem and stays next to that field.
  const [fileError, setFileError] = useState<string>('');
  const [passwordError, setPasswordError] = useState<string>('');
  const [showAddressSelection, setShowAddressSelection] = useState(false);
  const [keystoreData, setKeystoreData] = useState<Record<string, any> | null>(
    null
  );
  const [savedFileContent, setSavedFileContent] = useState<string | null>(null);

  useEffect(() => {
    if (!savedKeystoreFile) {
      return;
    }

    try {
      setFileName(keystoreFileName || 'keystore.json');
      setSavedFileContent(savedKeystoreFile);
    } catch (e) {
      console.error('Error parsing saved keystore file', e);
    }
  }, [savedKeystoreFile, keystoreFileName]);

  useEffect(() => {
    onShowAddressSelectionChange?.(showAddressSelection);
  }, [showAddressSelection, onShowAddressSelectionChange]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);
    setFileMeta('');
    setFileError('');
    setSavedFileContent(null);

    // Parse eagerly on selection (Section S: "the file states what it
    // is" -- kind + size -- rather than waiting until submit to find out
    // the file is unreadable).
    void parseKeystoreJSON(file).then((parsed) => {
      if (!parsed) {
        setFileError('Invalid keystore file format');
        return;
      }

      const kind = parsed.kind === 'mnemonic' ? 'mnemonic' : 'secret key';
      setFileMeta(`${kind} keystore · ${formatFileSize(file.size)}`);
    });
  };

  const handleFileRemove = () => {
    setSelectedFile(null);
    setFileName('');
    setFileMeta('');
    setSavedFileContent(null);
    setFileError('');
  };

  const handleSubmit = async (values: FileLoginFormValues) => {
    const file = values.file || selectedFile;
    const submittedPassword = values.password || password;

    setPasswordError('');

    if (!file && !savedFileContent) {
      setFileError('Please select a keystore file');
      return;
    }

    if (!submittedPassword) {
      setPasswordError('Please enter your keystore password');
      return;
    }

    let keystoreDataParsed;

    if (file) {
      keystoreDataParsed = await parseKeystoreJSON(file);
    } else if (savedFileContent) {
      // savedFileContent comes back out of persisted storage -- mirror
      // parseKeystoreJSON's own convention (resolve to a falsy value on a
      // parse failure, handled uniformly by the `!keystoreDataParsed` check
      // below) instead of letting a corrupted/tampered stored value throw
      // an uncaught SyntaxError here.
      try {
        keystoreDataParsed = JSON.parse(savedFileContent);
      } catch (parseError) {
        keystoreDataParsed = null;
      }
    }

    if (!keystoreDataParsed) {
      setFileError('Invalid keystore file format');
      return;
    }

    const walletData = accessWallet({
      kdContent: keystoreDataParsed,
      accessPassVal: submittedPassword,
      index: 0
    });

    if (!walletData) {
      setPasswordError('Invalid password or corrupted keystore file');
      return;
    }

    if (keystoreDataParsed.kind === 'mnemonic' && needsAddress) {
      setKeystoreData(keystoreDataParsed);
      setPassword(submittedPassword);
      setShowAddressSelection(true);

      return;
    }

    onSubmit({
      privateKey: walletData.privateKey,
      address: walletData.address,
      keystoreFile: savedFileContent || JSON.stringify(keystoreDataParsed),
      keystoreFileName: fileName
    });
  };

  const handleConfirmSelectedAddress = useCallback(
    (account: { index: number; address: string }) => {
      if (!account || !keystoreData) {
        return;
      }
      const walletData = accessWallet({
        kdContent: keystoreData,
        accessPassVal: password,
        index: account.index
      });
      if (walletData) {
        onSubmit({
          privateKey: walletData.privateKey,
          address: walletData.address,
          keystoreFile: savedFileContent || JSON.stringify(keystoreData),
          keystoreFileName: fileName,
          addressIndex: account.index
        });
      }
    },
    [keystoreData, password, onSubmit, savedFileContent, fileName]
  );

  if (needsAddress && showAddressSelection && keystoreData) {
    return (
      <div
        className='mx-auto flex w-full max-w-md flex-col'
        data-testid={DataTestIdsEnum.addressSelectionPanel}
      >
        <AddressScreens
          kdContent={keystoreData}
          accessPassVal={password}
          onConfirmSelectedAddress={handleConfirmSelectedAddress}
          className='p-0'
        />
      </div>
    );
  }

  return (
    <FileLoginPanel
      onSubmit={handleSubmit}
      fileName={fileName}
      fileMeta={fileMeta}
      onFileChange={handleFileChange}
      onFileRemove={handleFileRemove}
      fileLabel='Keystore File'
      fileTypeLabel='keystore'
      fileAccept='.json'
      fileInputId='keystore-file-input'
      dataTestId={DataTestIdsEnum.keystoreLoginPanel}
      fileUploadTestId={DataTestIdsEnum.keystoreBtn}
      initialValues={{
        file: savedFileContent ? new File([savedFileContent], fileName) : null,
        password
      }}
      skipValidation={Boolean(savedFileContent)}
      error={fileError}
      submitLabel='Access Wallet'
    >
      {(formikProps) => (
        <div>
          <div className='relative'>
            <input
              className='w-full rounded-low border border-canopy-line bg-canopy-bg p-2 pr-10 text-sm text-canopy-off placeholder-canopy-offDim'
              type={isPasswordVisible ? 'text' : 'password'}
              value={formikProps.values.password}
              onChange={formikProps.handleChange}
              onBlur={formikProps.handleBlur}
              name='password'
              placeholder='Password...'
              required
              data-testid={DataTestIdsEnum.accessPass}
            />
            <button
              type='button'
              onClick={() => setIsPasswordVisible((visible) => !visible)}
              aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
              className='absolute right-3 top-1/2 -translate-y-1/2 text-canopy-offDim hover:text-canopy-off'
            >
              <FontAwesomeIcon
                icon={isPasswordVisible ? faEyeSlash : faEye}
                className='h-4 w-4'
              />
            </button>
          </div>
          {formikProps.errors.password && formikProps.touched.password && (
            <div className='mt-1 text-sm text-danger-500'>
              {formikProps.errors.password}
            </div>
          )}
          {passwordError && (
            <div className='mt-1 text-sm text-danger-500'>{passwordError}</div>
          )}
        </div>
      )}
    </FileLoginPanel>
  );
};
