import { useState } from 'react';
import { formatFileSize } from 'components/FileDropzone';
import { FileLoginPanel, FileLoginFormValues } from 'components/FileLoginPanel';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import { parsePem } from 'providers/Pem/parsePem';

interface IPemPanelProps {
  onSubmit: (values: { privateKey: string; address: string }) => void;
}

export const PemPanel = ({ onSubmit }: IPemPanelProps) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [fileMeta, setFileMeta] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);
    setFileMeta(`PEM key · ${formatFileSize(file.size)}`);
    setError('');
  };

  const handleFileRemove = () => {
    setSelectedFile(null);
    setFileName('');
    setFileMeta('');
    setError('');
  };

  const handleSubmit = async (values: FileLoginFormValues) => {
    const file = values.file || selectedFile;

    if (!file) {
      setError('Please select a PEM file');
      return;
    }

    const pemData = await parsePem(file);
    if (!pemData) {
      setError('Invalid PEM file format');
      return;
    }

    onSubmit({
      privateKey: pemData.privateKey,
      address: pemData.address
    });
  };

  return (
    <FileLoginPanel
      onSubmit={handleSubmit}
      fileName={fileName}
      fileMeta={fileMeta}
      onFileChange={handleFileChange}
      onFileRemove={handleFileRemove}
      fileLabel='PEM File'
      fileTypeLabel='PEM'
      fileAccept='.pem'
      fileInputId='pem-file-input-panel'
      dataTestId={DataTestIdsEnum.pemLoginPanel}
      fileUploadTestId={DataTestIdsEnum.pemBtn}
      initialValues={{ file: null, password: '' }}
      error={error}
      submitLabel='Access Wallet'
    />
  );
};
