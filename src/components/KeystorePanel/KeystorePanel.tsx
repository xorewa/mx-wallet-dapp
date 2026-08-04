import { useCallback, useState, useEffect, ChangeEvent } from 'react';
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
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
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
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
    if (file) {
      setSelectedFile(file);
      setFileName(file.name);
      setError('');
      setSavedFileContent(null);
    }
  };

  const handleFileRemove = () => {
    setSelectedFile(null);
    setFileName('');
    setSavedFileContent(null);
    setError('');
  };

  const handleSubmit = async (values: FileLoginFormValues) => {
    const file = values.file || selectedFile;
    const submittedPassword = values.password || password;

    if (!file && !savedFileContent) {
      setError('Please select a keystore file');
      return;
    }

    if (!submittedPassword) {
      setError('Please enter your keystore password');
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
      setError('Invalid keystore file format');
      return;
    }

    const walletData = accessWallet({
      kdContent: keystoreDataParsed,
      accessPassVal: submittedPassword,
      index: 0
    });

    if (!walletData) {
      setError('Invalid password or corrupted keystore file');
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
    >
      {(formikProps) => (
        <div>
          <div className='relative'>
            <input
              className='w-full rounded-low border border-neutral-700 bg-neutral-950 p-2 pr-10 text-sm text-neutral-200 placeholder-neutral-500'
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
              className='absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300'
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
          {error && <div className='mt-1 text-sm text-danger-500'>{error}</div>}
        </div>
      )}
    </FileLoginPanel>
  );
};
