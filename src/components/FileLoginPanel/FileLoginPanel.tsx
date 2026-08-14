import { ChangeEvent, ReactNode } from 'react';
import { Formik, Form, FormikProps } from 'formik';
import { FileDropzone } from 'components/FileDropzone';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import { fileLoginFormSchema } from 'utils';

export interface FileLoginFormValues {
  file: File | null;
  password: string;
}

export interface FileLoginPanelProps {
  onSubmit: (values: FileLoginFormValues) => void;
  fileName: string;
  fileMeta?: string;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onFileRemove?: () => void;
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
  // Each consumer names the object it's submitting -- this used to be
  // hardcoded to "Access Wallet" here, which is why the staking flow
  // (Section S) couldn't reuse this panel for its own validator-key file.
  submitLabel?: string;
}

export const FileLoginPanel = ({
  onSubmit,
  fileName,
  fileMeta,
  onFileChange,
  onFileRemove,
  fileLabel,
  fileTypeLabel,
  fileAccept,
  fileInputId,
  dataTestId,
  fileUploadTestId,
  children,
  initialValues = { file: null, password: '' },
  error,
  skipValidation = false,
  submitLabel = 'Access Wallet'
}: FileLoginPanelProps) => {
  const defaultInitialValues: FileLoginFormValues = {
    file: null,
    password: '',
    ...initialValues
  };

  return (
    // No reserved min-height here -- an earlier version padded this out to
    // fit the dropzone's tallest (empty) state, but that just left dead
    // space below the shorter, loaded-state content instead of solving
    // anything. FileDropzone animates its own height change (see its
    // transition-[min-height] classes), so the panel settling into a
    // shorter, correct-for-its-content size reads as an intentional
    // collapse, not a layout glitch.
    <div
      className='mx-auto flex w-full max-w-md flex-col gap-4 text-canopy-off'
      data-testid={dataTestId}
    >
      <Formik
        initialValues={defaultInitialValues}
        validationSchema={skipValidation ? undefined : fileLoginFormSchema()}
        onSubmit={onSubmit}
      >
        {(formikProps: FormikProps<FileLoginFormValues>) => {
          const requiredFileError =
            formikProps.touched.file && formikProps.errors.file
              ? formikProps.errors.file
              : undefined;

          return (
            <Form className='flex flex-col gap-4'>
              <div data-testid={fileUploadTestId}>
                <FileDropzone
                  accept={fileAccept}
                  inputId={fileInputId}
                  dataTestId={DataTestIdsEnum.walletFile}
                  helperText={`Drag & drop your ${fileTypeLabel} file here`}
                  fileName={fileName}
                  fileMeta={fileMeta || (fileName ? `${fileLabel}` : undefined)}
                  error={error || requiredFileError}
                  onFileSelect={(file) => {
                    onFileChange({
                      target: { files: file ? [file] : [] }
                    } as unknown as ChangeEvent<HTMLInputElement>);
                    formikProps.setFieldValue('file', file);
                  }}
                  onRemove={() => {
                    formikProps.setFieldValue('file', null);
                    onFileRemove?.();
                  }}
                />
              </div>

              {children &&
                typeof children === 'function' &&
                children(formikProps)}

              <button
                type='submit'
                className='w-full rounded-low bg-canopy-forest py-2.5 text-sm font-semibold text-canopy-off hover:bg-canopy-forestDim disabled:cursor-not-allowed disabled:opacity-50'
                data-testid={DataTestIdsEnum.submitButton}
                disabled={
                  skipValidation
                    ? formikProps.isSubmitting
                    : !formikProps.isValid || formikProps.isSubmitting
                }
              >
                {submitLabel}
              </button>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
};
