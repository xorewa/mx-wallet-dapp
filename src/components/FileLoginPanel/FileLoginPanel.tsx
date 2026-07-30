import { ChangeEvent, DragEvent, ReactNode } from 'react';
import { faArrowUpFromBracket } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Formik, Form, FormikProps } from 'formik';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import { fileLoginFormSchema } from 'utils';

export interface FileLoginFormValues {
  file: File | null;
  password: string;
}

export interface FileLoginPanelProps {
  onSubmit: (values: FileLoginFormValues) => void;
  fileName: string;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  fileLabel: string;
  fileTypeLabel: string;
  fileAccept: string;
  fileInputId: string;
  dataTestId: string;
  fileUploadTestId: string;
  children?:
    | ReactNode
    | ((formikProps: FormikProps<FileLoginFormValues>) => ReactNode);
  initialValues?: Partial<FileLoginFormValues>;
  error?: string;
  skipValidation?: boolean;
}

export const FileLoginPanel = ({
  onSubmit,
  fileName,
  onFileChange,
  fileLabel,
  fileTypeLabel,
  fileAccept,
  fileInputId,
  dataTestId,
  fileUploadTestId,
  children,
  initialValues = { file: null, password: '' },
  error,
  skipValidation = false
}: FileLoginPanelProps) => {
  const defaultInitialValues: FileLoginFormValues = {
    file: null,
    password: '',
    ...initialValues
  };

  const handleDrop =
    (formikProps: FormikProps<FileLoginFormValues>) =>
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const file = event.dataTransfer.files?.[0];

      if (!file) {
        return;
      }

      onFileChange({
        target: { files: event.dataTransfer.files }
      } as unknown as ChangeEvent<HTMLInputElement>);
      formikProps.setFieldValue('file', file);
    };

  return (
    <div
      className='mx-auto flex w-full max-w-md flex-col gap-4 text-neutral-300'
      data-testid={dataTestId}
    >
      <Formik
        initialValues={defaultInitialValues}
        validationSchema={skipValidation ? undefined : fileLoginFormSchema()}
        onSubmit={onSubmit}
      >
        {(formikProps: FormikProps<FileLoginFormValues>) => (
          <Form className='flex flex-col gap-4'>
            <p className='text-center text-sm text-neutral-400'>
              Drag &amp; drop your {fileTypeLabel} file here or select file
            </p>

            <div
              className='flex flex-col items-center justify-center gap-2 rounded-medium border-2 border-dashed border-neutral-700 px-6 py-10 text-center'
              data-testid={fileUploadTestId}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop(formikProps)}
            >
              <input
                type='file'
                accept={fileAccept}
                onChange={(e) => {
                  onFileChange(e);
                  const file = e.target.files?.[0] || null;
                  formikProps.setFieldValue('file', file);
                }}
                className='hidden'
                id={fileInputId}
                data-testid={DataTestIdsEnum.walletFile}
              />

              <FontAwesomeIcon
                icon={faArrowUpFromBracket}
                className='h-5 w-5 text-neutral-500'
              />

              {fileName ? (
                <div>
                  <div className='text-sm text-neutral-200'>
                    {fileLabel} loaded
                  </div>
                  <div className='text-xs text-neutral-500'>{fileName}</div>
                </div>
              ) : (
                <label
                  htmlFor={fileInputId}
                  className='cursor-pointer text-sm text-neutral-400'
                >
                  Drag and drop here or{' '}
                  <span className='text-brand hover:underline'>
                    Select a file
                  </span>
                </label>
              )}
            </div>

            {formikProps.errors.file && formikProps.touched.file && (
              <div className='text-sm text-red-500'>
                {formikProps.errors.file}
              </div>
            )}
            {error && <div className='text-sm text-red-500'>{error}</div>}

            {children &&
              typeof children === 'function' &&
              children(formikProps)}

            <button
              type='submit'
              className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
              data-testid={DataTestIdsEnum.submitButton}
              disabled={
                skipValidation
                  ? formikProps.isSubmitting
                  : !formikProps.isValid || formikProps.isSubmitting
              }
            >
              Access Wallet
            </button>
          </Form>
        )}
      </Formik>
    </div>
  );
};
