import { ChangeEvent, DragEvent, useState } from 'react';
import {
  faArrowUpFromBracket,
  faFile,
  faTrash
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';

export interface FileDropzoneProps {
  accept: string;
  inputId: string;
  dataTestId: string;
  helperText: string;
  fileName: string;
  fileMeta?: string;
  error?: string;
  onFileSelect: (file: File | null) => void;
  onRemove: () => void;
}

// Section S of the design handoff: one dropzone primitive, four states
// (empty / loaded / rejected / loaded-with-parsed-count), shared by
// Keystore login, PEM login and Add Nodes' validator-key picker -- those
// three previously hand-rolled three different dropzones (two nearly
// identical inside FileLoginPanel-based consumers, one fully separate in
// AddNodesModal). The dropzone itself collapses to a ~60px row once a
// file is chosen instead of staying a permanent 300px frame with the
// selected filename shown inside it -- `fileMeta` is where a consumer
// states what the file actually is ("mnemonic keystore · 4 KB",
// "2 keys found · 5,000 xEGLD required"), not just that a file loaded.
export const FileDropzone = ({
  accept,
  inputId,
  dataTestId,
  helperText,
  fileName,
  fileMeta,
  error,
  onFileSelect,
  onRemove
}: FileDropzoneProps) => {
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragActive(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    onFileSelect(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    onFileSelect(event.target.files?.[0] ?? null);
  };

  if (fileName) {
    return (
      <div className='flex flex-col gap-1.5'>
        <div
          className={classNames(
            'flex min-h-[76px] items-center gap-3 rounded-low border px-4 py-3',
            error
              ? 'border-danger-600 bg-danger-950'
              : 'border-canopy-line bg-canopy-bg3'
          )}
        >
          <FontAwesomeIcon
            icon={faFile}
            className={classNames(
              'h-4 w-4 shrink-0',
              error ? 'text-danger-400' : 'text-canopy-offDim'
            )}
          />
          <div className='min-w-0 flex-1'>
            <p className='truncate text-sm text-canopy-off'>{fileName}</p>
            {(fileMeta || error) && (
              <p
                className={classNames(
                  'truncate text-xs',
                  error ? 'text-danger-400' : 'text-canopy-offDim'
                )}
              >
                {error || fileMeta}
              </p>
            )}
          </div>
          <button
            type='button'
            onClick={onRemove}
            aria-label='Remove file'
            className='shrink-0 text-canopy-offDim hover:text-canopy-off focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest'
          >
            <FontAwesomeIcon icon={faTrash} className='h-3.5 w-3.5' />
          </button>
        </div>
      </div>
    );
  }

  return (
    <label
      htmlFor={inputId}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragActive(true);
      }}
      onDragLeave={() => setIsDragActive(false)}
      onDrop={handleDrop}
      className={classNames(
        'flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-3 rounded-low border-2 border-dashed px-6 py-7 text-center transition-colors',
        isDragActive
          ? 'border-canopy-forest bg-canopy-forest/[0.08]'
          : 'border-canopy-lineStrong hover:border-canopy-forest'
      )}
    >
      <input
        type='file'
        accept={accept}
        onChange={handleInputChange}
        className='hidden'
        id={inputId}
        data-testid={dataTestId}
      />
      <FontAwesomeIcon
        icon={faArrowUpFromBracket}
        className='h-7 w-7 text-canopy-offDim'
      />
      <div className='flex flex-col gap-1'>
        <p className='text-sm text-canopy-off'>{helperText}</p>
        <p className='text-sm text-canopy-gold'>or select a file</p>
      </div>
    </label>
  );
};
